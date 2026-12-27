import { useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { createContext, useContext, useEffect, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Color, MathUtils, ShaderChunk } from 'three';
import type { Group, Material, Mesh, Object3D } from 'three';
import type { ProjectModule } from '../../data/projects';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { useStopMotionFrame } from '../animation/stopMotion';
import { STUD_PITCH } from '../primitives/legoMetrics';
import { snapOffset } from '../sections/assemblyMotion';
import type { useAssemblyTime } from '../sections/assemblyMotion';
import { getExplodeOffset, getExtraction, getModuleLayout } from './moduleLayout';
import type { ModuleLayout } from './moduleLayout';
import { METAL_FINISH } from './moduleParts';

/**
 * Transient animation state shared between a module shell and the micro-animations of its
 * children. It is mutated in place every frame (never through React state).
 */
export interface ModuleMotion {
  /** 0..1 hover lift. */
  hover: number;
  /** 0..1 how far the module is extracted from the structure. */
  select: number;
  /** 0..1 how much the module is receded/desaturated because another one is selected. */
  dim: number;
  /** 0..1 exploded-view amount. */
  explode: number;
  /** 0..1 separation between detachable layers inside a module. */
  layer: number;
}

const IDLE_MOTION: ModuleMotion = {
  hover: 0, select: 0, dim: 0, explode: 0, layer: 0,
};

const ModuleMotionContext = createContext<ModuleMotion>(IDLE_MOTION);

export function useModuleMotion() {
  return useContext(ModuleMotionContext);
}

const HOVER_LIFT = 0.08;
const RECEDE_DISTANCE = 0.24;
const DIM_DESATURATION = 0.8;
const DIM_OPACITY = 0.3;
/** Underdamped spring (zeta ~ 0.66): the module overshoots slightly and clicks back into its pins. */
const SPRING_STIFFNESS = 70;
const SPRING_DAMPING = 11;

interface DimBase {
  material: DimmableMaterial;
  color: Color | null;
  opacity: number;
  transparent: boolean;
  depthWrite: boolean;
}

type DimmableMaterial = Material & { color?: Color };

const grayTarget = new Color();
const DIMMABLE_OPAQUE_CHUNK = ShaderChunk.opaque_fragment.replace(
  /#ifdef OPAQUE[\s\S]*?#endif/,
  '',
);

/**
 * Pre-patches the fragment shader on mount so toggling `material.transparent` during dimming
 * never needs `material.needsUpdate = true` or triggers a WebGL program recompilation on click.
 */
function prepareDimmableShader(material: DimmableMaterial) {
  if (material.userData.dimShaderReady === true) return;
  material.userData.dimShaderReady = true;
  const previousCompile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    previousCompile?.call(material, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      DIMMABLE_OPAQUE_CHUNK,
    );
  };
  const previousCacheKey = material.customProgramCacheKey;
  material.customProgramCacheKey = () => `${previousCacheKey.call(material)}|dimmable`;
  material.needsUpdate = true;
}

function dimMaterial(base: DimBase, dim: number) {
  const { material } = base;
  if (material.color && base.color) {
    const luma = base.color.r * 0.2126 + base.color.g * 0.7152 + base.color.b * 0.0722;
    const gray = luma * 0.8 + 0.2;
    material.color.copy(base.color).lerp(grayTarget.setRGB(gray, gray, gray), DIM_DESATURATION * dim);
  }
  material.opacity = base.opacity * (1 - DIM_OPACITY * dim);
  material.transparent = base.transparent || dim > 0.01;
  material.depthWrite = base.depthWrite && !(dim > 0.01);
}

function collectDimmableMaterials(object: Object3D, materials: Set<DimmableMaterial>) {
  if (object.userData.noDim === true) return;
  const material = (object as Mesh).material as DimmableMaterial | DimmableMaterial[] | undefined;
  if (material) {
    for (const entry of Array.isArray(material) ? material : [material]) {
      if (entry.userData.noDim !== true) materials.add(entry);
    }
  }
  for (const child of object.children) collectDimmableMaterials(child, materials);
}

/** Connector pins that slide out of the module underside in exploded view. */
function ConnectorPins({ layout }: { layout: ModuleLayout }) {
  const motion = useModuleMotion();
  const pins = useRef<Group>(null);
  const [width, depth] = layout.footprint;
  const studs: [number, number][] = [];
  for (let x = 0; x < width; x++) {
    for (let z = 0; z < depth; z++) {
      studs.push([(x - (width - 1) / 2) * STUD_PITCH, (z - (depth - 1) / 2) * STUD_PITCH]);
    }
  }

  useStopMotionFrame(() => {
    if (!pins.current) return;
    const extension = MathUtils.smoothstep(motion.explode, 0.05, 0.85);
    pins.current.visible = extension > 0.01;
    pins.current.scale.y = Math.max(extension, 0.001);
  });

  return (
    <group ref={pins} position-y={layout.bottomY + 0.02} visible={false}>
      {studs.map(([x, z]) => (
        <group key={`${x},${z}`} position={[x, 0, z]}>
          <mesh position-y={-0.2} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.4, 14]} />
            <meshPhysicalMaterial color="#c3cad4" {...METAL_FINISH} />
          </mesh>
          <mesh position-y={-0.02} castShadow>
            <cylinderGeometry args={[0.15, 0.15, 0.04, 14]} />
            <meshPhysicalMaterial color="#f5c518" {...METAL_FINISH} metalness={0.3} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

interface ModuleShellProps {
  project: ProjectModule;
  order: number;
  clock: ReturnType<typeof useAssemblyTime>;
  children: ReactNode;
}

export function ModuleShell({
  project, order, clock, children,
}: ModuleShellProps) {
  const group = useRef<Group>(null);
  const content = useRef<Group>(null);
  const canvas = useThree((state) => state.gl.domElement);
  const layout = getModuleLayout(project.id);
  const motion = useRef<ModuleMotion>({ ...IDLE_MOTION }).current;
  const spring = useRef({ position: 0, velocity: 0, wasOut: false, dimApplied: 0 }).current;
  const dimMaterials = useRef<DimBase[]>([]);
  const [slotX, slotY, slotZ] = project.gridSlot;
  const extraction = getExtraction(project);
  const explodeOffset = getExplodeOffset(project);
  const drop = 3.2 + order * 0.45;

  useEffect(() => {
    const unsubscribe = usePortfolioStore.subscribe((state, previous) => {
      if (state.activeStep !== 3 && previous.hoveredProjectId === project.id) canvas.style.cursor = '';
    });
    return () => {
      unsubscribe();
      if (usePortfolioStore.getState().hoveredProjectId === project.id) {
        canvas.style.cursor = '';
        usePortfolioStore.getState().setHoveredProject(null);
      }
    };
  }, [canvas, project.id]);

  useLayoutEffect(() => {
    const root = content.current;
    if (!root) return;
    const originals = new WeakMap<DimmableMaterial, DimBase>();
    const refreshMaterials = () => {
      const materials = new Set<DimmableMaterial>();
      collectDimmableMaterials(root, materials);
      dimMaterials.current = Array.from(materials, (material) => {
        prepareDimmableShader(material);
        const original = originals.get(material);
        if (original) return original;
        const base = {
          material,
          color: material.color?.clone() ?? null,
          opacity: material.opacity,
          transparent: material.transparent,
          depthWrite: material.depthWrite,
        };
        originals.set(material, base);
        if (spring.dimApplied > 0) dimMaterial(base, spring.dimApplied);
        return base;
      });
    };
    // A configured GLB can replace the procedural fallback after loading.
    root.addEventListener('childadded', refreshMaterials);
    root.addEventListener('childremoved', refreshMaterials);
    refreshMaterials();
    return () => {
      root.removeEventListener('childadded', refreshMaterials);
      root.removeEventListener('childremoved', refreshMaterials);
    };
  }, [spring]);

  useStopMotionFrame((_, elapsed, reduced) => {
    const outer = group.current;
    if (!outer) return;
    const delta = Math.min(elapsed, 0.25);
    const state = usePortfolioStore.getState();
    const selected = state.selectedProjectId === project.id;
    const receded = state.selectedProjectId !== null && !selected;
    const hovered = state.hoveredProjectId === project.id && !selected;

    // Integrate the spring in small steps, publishing just one LEGO pose per sample.
    const goal = selected ? 1 : 0;
    if (reduced) {
      spring.position = goal;
      spring.velocity = 0;
    } else {
      const substeps = Math.ceil(delta * 60);
      const dt = substeps === 0 ? 0 : delta / substeps;
      for (let index = 0; index < substeps; index++) {
        spring.velocity += (SPRING_STIFFNESS * (goal - spring.position) - SPRING_DAMPING * spring.velocity) * dt;
        spring.position += spring.velocity * dt;
      }
      if (Math.abs(goal - spring.position) < 0.002 && Math.abs(spring.velocity) < 0.015) {
        spring.position = goal;
        spring.velocity = 0;
      }
    }
    if (spring.position > 0.6) spring.wasOut = true;
    const reseated = spring.wasOut && !selected && spring.position < 0.05;
    if (reseated) spring.wasOut = false;

    motion.select = Math.max(0, spring.position);
    motion.hover = reduced ? 0 : MathUtils.damp(motion.hover, hovered ? 1 : 0, 14, delta);
    motion.dim = reduced ? Number(receded) : MathUtils.damp(motion.dim, Number(receded), 6, delta);
    motion.explode = reduced ? Number(state.isExploded) : MathUtils.damp(motion.explode, Number(state.isExploded), 8, delta);
    motion.layer = MathUtils.clamp(
      Math.max(motion.select, motion.explode * 0.85) + motion.hover * 0.22, 0, 1,
    );

    const arrival = snapOffset(clock.current, 0.62 + order * 0.34, drop, 0.42, 0.14);
    const seat = !reduced && reseated ? 0.025 : 0;
    outer.position.set(
      slotX + extraction[0] * spring.position + explodeOffset[0] * motion.explode,
      slotY + extraction[1] * spring.position + explodeOffset[1] * motion.explode
        + motion.hover * HOVER_LIFT + seat + arrival - motion.dim * 0.03,
      slotZ + extraction[2] * spring.position + explodeOffset[2] * motion.explode
        - motion.dim * RECEDE_DISTANCE,
    );

    const dim = motion.dim < 0.002 ? 0 : motion.dim;
    if (dim !== spring.dimApplied && (dim === 0 || Math.abs(dim - spring.dimApplied) > 0.002)) {
      spring.dimApplied = dim;
      for (const material of dimMaterials.current) dimMaterial(material, dim);
    }
  }, -0.25);

  const pointerOver = (event: ThreeEvent<PointerEvent>) => {
    const state = usePortfolioStore.getState();
    if (state.activeStep !== 3) return;
    event.stopPropagation();
    canvas.style.cursor = 'pointer';
    if (state.hoveredProjectId !== project.id) state.setHoveredProject(project.id);
  };

  const pointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    const state = usePortfolioStore.getState();
    if (state.hoveredProjectId === project.id) {
      canvas.style.cursor = '';
      state.setHoveredProject(null);
    }
  };

  const click = (event: ThreeEvent<MouseEvent>) => {
    const state = usePortfolioStore.getState();
    if (state.activeStep !== 3 || event.delta > 6) return;
    event.stopPropagation();
    state.selectProject(state.selectedProjectId === project.id ? null : project.id);
  };

  return (
    <ModuleMotionContext.Provider value={motion}>
      <group
        ref={group}
        position={[slotX, slotY + drop, slotZ]}
        onPointerOver={pointerOver}
        onPointerOut={pointerOut}
        onClick={click}
      >
        <group ref={content} position={layout.contentOffset}>
          {children}
          <ConnectorPins layout={layout} />
        </group>
      </group>
    </ModuleMotionContext.Provider>
  );
}
