import { useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { Color, MathUtils, ShaderChunk } from 'three';
import type { Group, Material, Mesh, Object3D } from 'three';
import type { ProjectModule } from '../../data/projects';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { AssemblyContext } from '../kit/Build';
import { keepShadowsFresh, spring as createSpring, stepSpring, useMotionFrame } from '../motion/motion';
import type { AssemblyClock } from '../motion/motion';
import { STUD_PITCH } from '../primitives/legoMetrics';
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

/** Downward impulse on hover: the module presses into its studs and pops back. */
const HOVER_PRESS = -0.55;
const HOVER_LIFT = 0.05;
const RECEDE_DISTANCE = 0.24;
const DIM_DESATURATION = 0.8;
const DIM_OPACITY = 0.3;
/** Underdamped spring (zeta ~ 0.55): the module overshoots and clicks back into its pins. */
const SPRING_STIFFNESS = 150;
const SPRING_DAMPING = 13.5;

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

  useMotionFrame(() => {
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
  clock: AssemblyClock;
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
  const extract = useRef(createSpring()).current;
  const bob = useRef(createSpring()).current;
  const tiltX = useRef(createSpring()).current;
  const tiltZ = useRef(createSpring()).current;
  const spring = useRef({ wasOut: false, wasHovered: false, dimApplied: 0 }).current;
  const pointer = useRef({ x: 0, z: 0 }).current;
  const dimMaterials = useRef<DimBase[]>([]);
  const [slotX, slotY, slotZ] = project.gridSlot;
  const extraction = getExtraction(project);
  const explodeOffset = getExplodeOffset(project);
  const assembly = useMemo(() => ({
    clock,
    delay: 0.35 + order * 0.5,
    spread: () => motion.explode,
  }), [clock, motion, order]);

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

  useMotionFrame((_, delta, reduced) => {
    const outer = group.current;
    if (!outer) return;
    const state = usePortfolioStore.getState();
    const selected = state.selectedProjectId === project.id;
    const receded = state.selectedProjectId !== null && !selected;
    const hovered = state.hoveredProjectId === project.id && !selected;

    const goal = selected ? 1 : 0;
    let moving = false;
    if (reduced) {
      extract.value = goal;
      extract.velocity = bob.value = bob.velocity = 0;
    } else {
      if (hovered && !spring.wasHovered) bob.velocity += HOVER_PRESS;
      moving = stepSpring(extract, goal, delta, SPRING_STIFFNESS, SPRING_DAMPING);
      moving = stepSpring(bob, hovered ? HOVER_LIFT : 0, delta, 320, 15) || moving;
      // The hovered module leans a few degrees towards the cursor, like a part being nudged.
      moving = stepSpring(tiltX, hovered ? pointer.z * 0.045 : 0, delta, 130, 14) || moving;
      moving = stepSpring(tiltZ, hovered ? -pointer.x * 0.045 : 0, delta, 130, 14) || moving;
    }
    spring.wasHovered = hovered;
    if (extract.value > 0.6) spring.wasOut = true;
    if (spring.wasOut && !selected && extract.value < 0.05) {
      spring.wasOut = false;
      bob.velocity -= 0.5;
    }

    motion.select = Math.max(0, extract.value);
    motion.hover = reduced ? 0 : MathUtils.damp(motion.hover, hovered ? 1 : 0, 14, delta);
    motion.dim = reduced ? Number(receded) : MathUtils.damp(motion.dim, Number(receded), 6, delta);
    motion.explode = reduced ? Number(state.isExploded) : MathUtils.damp(motion.explode, Number(state.isExploded), 8, delta);
    if (moving || Math.abs(motion.explode - Number(state.isExploded)) > 0.002) keepShadowsFresh();
    motion.layer = MathUtils.clamp(
      Math.max(motion.select, motion.explode * 0.85) + motion.hover * 0.22, 0, 1,
    );

    outer.position.set(
      slotX + extraction[0] * extract.value + explodeOffset[0] * motion.explode,
      slotY + extraction[1] * extract.value + explodeOffset[1] * motion.explode
        + bob.value - motion.dim * 0.03,
      slotZ + extraction[2] * extract.value + explodeOffset[2] * motion.explode
        - motion.dim * RECEDE_DISTANCE,
    );
    outer.rotation.set(tiltX.value, 0, tiltZ.value);

    const dim = motion.dim < 0.002 ? 0 : motion.dim;
    if (dim !== spring.dimApplied && (dim === 0 || Math.abs(dim - spring.dimApplied) > 0.002)) {
      spring.dimApplied = dim;
      for (const material of dimMaterials.current) dimMaterial(material, dim);
    }
  }, -0.25);

  const pointerMove = (event: ThreeEvent<PointerEvent>) => {
    const node = group.current;
    if (!node) return;
    pointer.x = MathUtils.clamp(event.point.x - node.matrixWorld.elements[12], -1, 1);
    pointer.z = MathUtils.clamp(event.point.z - node.matrixWorld.elements[14], -1, 1);
  };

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
        position={[slotX, slotY, slotZ]}
        onPointerMove={pointerMove}
        onPointerOver={pointerOver}
        onPointerOut={pointerOut}
        onClick={click}
      >
        <group ref={content} position={layout.contentOffset}>
          <AssemblyContext.Provider value={assembly}>{children}</AssemblyContext.Provider>
          <ConnectorPins layout={layout} />
        </group>
      </group>
    </ModuleMotionContext.Provider>
  );
}
