import type { ThreeElements } from '@react-three/fiber';
import { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { MathUtils, MeshPhysicalMaterial } from 'three';
import type { BufferGeometry, Group } from 'three';
import { keepShadowsFresh, snapPose, stepDelay, useMotionFrame } from '../motion/motion';
import type { AssemblyClock } from '../motion/motion';
import { ABS_FINISH, CLEAN_ABS_FINISH } from '../primitives/legoMetrics';
import { mergePieces, PLATE, pieceGeometries, pieceSpan } from './pieces';
import type { Finish, MocPieces, Piece } from './pieces';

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
  const profile = explodeProfile(pieces);
  for (const piece of pieces) {
    // One layer per (assembly step, exploded band): the step keeps the build order, the band the explode order.
    const layerKey = piece.step * 16 + profile.bandOf(piece);
    let layer = layers.get(layerKey);
    if (!layer) layers.set(layerKey, layer = new Map());
    const key = `${piece.finish}|${piece.color}`;
    let batch = layer.get(key);
    if (!batch) layer.set(key, batch = { parts: [], piece });
    batch.parts.push(...pieceGeometries(piece, pieces));
  }
  const steps = [...layers.entries()].sort(([a], [b]) => a - b).map(([layerKey, layer]) => ({
    step: Math.floor(layerKey / 16),
    band: layerKey % 16,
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
  /** Pass 0 to disable the exploded view for this model. */
  spreadGap?: number;
  drop?: number;
};

function Layer({ step, lift, drop, seed, children }: {
  step: number; lift: number; drop: number; seed: number; children: ReactNode;
}) {
  const group = usePressFit(step, lift, drop, 0, seed);
  return <group ref={group}>{children}</group>;
}

/**
 * Technical exploded view: the model is sliced into 3-5 horizontal bands (base, structure, panel,
 * equipment...). Every band rises by a strictly larger offset (world units) than the one below.
 */
const BAND_LIFTS = [0, 0.5, 1.1, 1.8, 2.55, 3.4];

interface ExplodeProfile {
  scale: number;
  bandOf: (piece: Piece) => number;
  bandAt: (plateY: number) => number;
}

const profiles = new WeakMap<Piece[], ExplodeProfile>();

function explodeProfile(pieces: Piece[]): ExplodeProfile {
  const cached = profiles.get(pieces);
  if (cached) return cached;
  let bottom = Infinity;
  let top = -Infinity;
  for (const piece of pieces) {
    const [low, high] = pieceSpan(piece);
    bottom = Math.min(bottom, low);
    top = Math.max(top, high);
  }
  const height = Math.max(top - bottom, 1);
  const count = (pieces as MocPieces).bands ?? MathUtils.clamp(Math.round((height * PLATE) / 0.32), 3, 5);
  const size = height / count;
  const bandAt = (plateY: number) => Math.max(0, Math.min(BAND_LIFTS.length - 1, Math.floor((plateY - bottom) / size)));
  const profile: ExplodeProfile = {
    bandAt,
    scale: (pieces as MocPieces).liftScale ?? 1,
    bandOf: (piece) => {
      const [low, high] = pieceSpan(piece);
      return Math.min(count - 1, bandAt(piece.anchorY ?? (low + high) / 2));
    },
  };
  profiles.set(pieces, profile);
  return profile;
}

/** Exploded rise (world units) of whatever sits at plate height `plateY` of `pieces` (above the top = the next band up). */
export function explodeLift(pieces: Piece[], plateY: number) {
  const profile = explodeProfile(pieces);
  return BAND_LIFTS[profile.bandAt(plateY)] * profile.scale;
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

export function Build({ pieces, spreadGap = 1, drop = 0.9, ...groupProps }: BuildProps) {
  const model = useMemo(() => compile(pieces), [pieces]);
  const scale = explodeProfile(pieces).scale;

  useEffect(() => () => {
    model.steps.forEach(({ batches }) => batches.forEach(({ geometry }) => geometry.dispose()));
    model.materials.forEach((material) => material.dispose());
  }, [model]);

  return (
    <group {...groupProps}>
      {model.steps.map(({ step, band, batches }, index) => (
        <Layer
          key={`${step}|${band}`}
          step={step}
          lift={spreadGap > 0 ? BAND_LIFTS[band] * scale : 0}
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
