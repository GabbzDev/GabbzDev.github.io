import { RoundedBox } from '@react-three/drei';
import type { ThreeElements } from '@react-three/fiber';
import { useMemo } from 'react';
import { Quaternion, Vector3 } from 'three';
import type { ColorRepresentation } from 'three';
import type { Vec3Tuple } from '../../data/projects';
import { ABS_FINISH, CLEAN_ABS_FINISH } from '../primitives/legoMetrics';

export const METAL_FINISH = {
  roughness: 0.26,
  metalness: 0.85,
  clearcoat: 0.2,
  clearcoatRoughness: 0.25,
  envMapIntensity: 1.15,
};

export const GRAPHITE = '#2b3340';
export const CHARCOAL = '#1c222c';
export const STEEL = '#aab3c0';
export const LEGO_RED = '#D92B2B';
export const LEGO_BLUE = '#1E64C8';
export const LEGO_GREEN = '#1F9D55';
export const LEGO_YELLOW = '#F5C518';

type PartProps = Omit<ThreeElements['mesh'], 'args'> & {
  size: Vec3Tuple;
  color: ColorRepresentation;
  radius?: number;
  metal?: boolean;
  imperfections?: boolean;
};

/** A rounded, ABS-finished box. Its origin is the geometric centre. */
export function Part({
  size, color, radius = 0.03, metal = false, imperfections = true, children, ...meshProps
}: PartProps) {
  return (
    <RoundedBox
      args={size}
      radius={Math.min(radius, Math.min(...size) / 2 - 0.001)}
      smoothness={2}
      castShadow
      receiveShadow
      {...meshProps}
    >
      <meshPhysicalMaterial color={color} {...(metal ? METAL_FINISH : imperfections ? ABS_FINISH : CLEAN_ABS_FINISH)} />
      {children}
    </RoundedBox>
  );
}

type CylinderProps = Omit<ThreeElements['mesh'], 'args'> & {
  radius: number;
  height: number;
  color: ColorRepresentation;
  segments?: number;
  metal?: boolean;
  radiusBottom?: number;
};

/** Cylinder whose axis runs along local Y (rotate the mesh to change it). */
export function Cylinder({
  radius, radiusBottom, height, color, segments = 20, metal = false, children, ...meshProps
}: CylinderProps) {
  return (
    <mesh castShadow receiveShadow {...meshProps}>
      <cylinderGeometry args={[radius, radiusBottom ?? radius, height, segments]} />
      <meshPhysicalMaterial color={color} {...(metal ? METAL_FINISH : ABS_FINISH)} />
      {children}
    </mesh>
  );
}

const UP = new Vector3(0, 1, 0);

/** A thin rod running between two points (crane stays, lattice braces, cables). */
export function Rod({
  from, to, radius = 0.015, color, metal = false,
}: {
  from: Vec3Tuple;
  to: Vec3Tuple;
  radius?: number;
  color: ColorRepresentation;
  metal?: boolean;
}) {
  const { position, length, quaternion } = useMemo(() => {
    const start = new Vector3(...from);
    const direction = new Vector3(...to).sub(start);
    const rodLength = direction.length();
    return {
      position: start.clone().addScaledVector(direction, 0.5).toArray() as Vec3Tuple,
      length: rodLength,
      quaternion: new Quaternion().setFromUnitVectors(UP, direction.normalize()),
    };
  }, [from, to]);

  return (
    <mesh position={position} quaternion={quaternion} castShadow>
      <cylinderGeometry args={[radius, radius, length, 8]} />
      <meshPhysicalMaterial color={color} {...(metal ? METAL_FINISH : ABS_FINISH)} />
    </mesh>
  );
}
