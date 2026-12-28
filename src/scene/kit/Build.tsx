import type { ThreeElements } from '@react-three/fiber';
import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { MeshPhysicalMaterial } from 'three';
import type { BufferGeometry, Group } from 'three';
import { keepShadowsFresh, snapPose, stepDelay, useMotionFrame } from '../motion/motion';
import type { AssemblyClock } from '../motion/motion';
import { ABS_FINISH, CLEAN_ABS_FINISH } from '../primitives/legoMetrics';
import { mergePieces, pieceGeometries } from './pieces';
import type { Finish, Piece } from './pieces';

export function createMaterial(color: string, finish: Finish) {
  const material = new MeshPhysicalMaterial();
  material.color.set(color);
  switch (finish) {
    case 'metal':
      Object.assign(material, { roughness: 0.36, metalness: 0.78, clearcoat: 0.15, envMapIntensity: 1.2 });
      break;
    case 'chrome':
      Object.assign(material, { roughness: 0.12, metalness: 0.95, envMapIntensity: 1.5 });
      break;
    case 'rubber':
      Object.assign(material, { roughness: 0.86, metalness: 0, envMapIntensity: 0.4 });
      break;
    case 'trans':
      Object.assign(material, {
        ...CLEAN_ABS_FINISH, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04,
        transparent: true, opacity: 0.58, envMapIntensity: 1.6,
      });
      material.emissive.set(color);
      material.emissiveIntensity = 0.18;
      break;
    case 'glow':
      Object.assign(material, { roughness: 0.3, metalness: 0, toneMapped: false });
      material.emissive.set(color);
      material.emissiveIntensity = 1.5;
      break;
    default:
      material.setValues(ABS_FINISH);
  }
  return material;
}

interface Assembly {
  clock?: AssemblyClock;
  /** Seconds before the first layer of this model starts. */
  delay: number;
  /** 0..1 exploded amount; layers pull apart like an instruction booklet. */
  spread?: () => number;
}

/** Lets a whole model share one timeline without threading props through every part. */
export const AssemblyContext = createContext<Assembly>({ delay: 0 });

/** Applies the press-fit arrival (and exploded offset) of one layer to a group. */
function usePressFit(step: number, lift: number, drop: number, baseY = 0, seed = step) {
  const { clock, delay, spread } = useContext(AssemblyContext);
  const group = useRef<Group>(null);
  useMotionFrame(() => {
    const node = group.current;
    if (!node) return;
    const pose = snapPose(clock ? clock.current : Infinity, delay + stepDelay(step), drop);
    const y = baseY + pose.y + (spread ? spread() * lift : 0);
    if (node.visible !== pose.visible || Math.abs(node.position.y - y) > 0.0004) keepShadowsFresh();
    node.visible = pose.visible;
    node.position.y = y;
    // Alternate the crooked entry so consecutive layers do not look cloned.
    node.rotation.z = pose.tilt * (seed % 2 ? 0.035 : -0.028);
    node.rotation.x = pose.tilt * (seed % 3 ? -0.022 : 0.03);
  });
  return group;
}

/** A moving sub-assembly (fan, character, wheel) that clicks in at its own step. */
export function Snap({
  step, position = [0, 0, 0], lift = 0, drop = 0.7, children, ...groupProps
}: Omit<ThreeElements['group'], 'position'> & {
  step: number;
  position?: [number, number, number];
  lift?: number;
  drop?: number;
  children: ReactNode;
}) {
  const group = usePressFit(step, lift, drop);
  return (
    <group {...groupProps} position={position}>
      <group ref={group}>{children}</group>
    </group>
  );
}

interface Batch {
  key: string;
  geometry: BufferGeometry;
  material: MeshPhysicalMaterial;
  shadow: boolean;
}

/** One draw call per colour per assembly layer. */
/** One draw call per colour per assembly layer. */
function compile(pieces: Piece[]) {
  const materials = new Map<string, MeshPhysicalMaterial>();
  const layers = new Map<number, Map<string, { parts: BufferGeometry[]; piece: Piece }>>();
  for (const piece of pieces) {
    let layer = layers.get(piece.step);
    if (!layer) layers.set(piece.step, layer = new Map());
    const key = `${piece.finish}|${piece.color}`;
    let batch = layer.get(key);
    if (!batch) layer.set(key, batch = { parts: [], piece });
    batch.parts.push(...pieceGeometries(piece, pieces));
  }
  const steps = [...layers.entries()].sort(([a], [b]) => a - b).map(([step, layer]) => ({
    step,
    batches: [...layer.entries()].map(([key, { parts, piece }]): Batch => {
      let material = materials.get(key);
      if (!material) materials.set(key, material = createMaterial(piece.color, piece.finish));
      return {
        key,
        geometry: mergePieces(parts),
        material,
        shadow: piece.finish !== 'trans' && piece.finish !== 'glow',
      };
    }),
  }));
  return { steps, materials };
}

type BuildProps = ThreeElements['group'] & {
  /** Module-level constant (the model is compiled once per array). */
  pieces: Piece[];
  spreadGap?: number;
  drop?: number;
};

function Layer({ step, lift, drop, seed, children }: {
  step: number; lift: number; drop: number; seed: number; children: ReactNode;
}) {
  const group = usePressFit(step, lift, drop, 0, seed);
  return <group ref={group}>{children}</group>;
}

/** Exploded layers rise further the higher they sit, so the top of a build clears everything below. */
const LIFT_BOOST = 2.4;

function layerLift(index: number, count: number, spreadGap: number) {
  return index * spreadGap * LIFT_BOOST * (1 + (0.6 * index) / count);
}

/** Exploded rise of the layer holding `step`, so parts snapped onto a Build travel with it. */
export function explodeLift(pieces: Piece[], spreadGap: number, step: number) {
  const steps = [...new Set(pieces.map((piece) => piece.step))].sort((a, b) => a - b);
  const index = Math.max(0, steps.filter((value) => value <= step).length - 1);
  return layerLift(index, steps.length, spreadGap);
}

/** Rides along with a Build layer in exploded view (for objects that stand on a lifted layer). */
export function Lift({ by, children }: { by: number; children: ReactNode }) {
  const { spread } = useContext(AssemblyContext);
  const group = useRef<Group>(null);
  useMotionFrame(() => {
    if (group.current) group.current.position.y = spread ? spread() * by : 0;
  });
  return <group ref={group}>{children}</group>;
}

export function Build({ pieces, spreadGap = 0.11, drop = 0.9, ...groupProps }: BuildProps) {
  const model = useMemo(() => compile(pieces), [pieces]);

  useEffect(() => () => {
    model.steps.forEach(({ batches }) => batches.forEach(({ geometry }) => geometry.dispose()));
    model.materials.forEach((material) => material.dispose());
  }, [model]);

  return (
    <group {...groupProps}>
      {model.steps.map(({ step, batches }, index) => (
        <Layer
          key={step}
          step={step}
          lift={layerLift(index, model.steps.length, spreadGap)}
          drop={drop}
          seed={index}
        >
          {batches.map(({ key, geometry, material, shadow }) => (
            <mesh key={key} geometry={geometry} material={material} castShadow={shadow} receiveShadow />
          ))}
        </Layer>
      ))}
    </group>
  );
}
