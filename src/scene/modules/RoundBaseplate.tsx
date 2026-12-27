import { useStopMotionFrame } from '../animation/stopMotion';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  Color, ExtrudeGeometry, LatheGeometry, MathUtils, Matrix4, Path, Shape, Vector2,
} from 'three';
import type { Group, InstancedMesh } from 'three';
import type { PortfolioState } from '../../store/usePortfolioStore';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { studGeometry } from '../primitives/ProceduralBrick';
import { ABS_FINISH, PLATE_HEIGHT, STUD_PITCH } from '../primitives/legoMetrics';

const PALETTE = ['#D92B2B', '#F5C518', '#1E64C8', '#1F9D55'];

function tierGeometry(radius: number, bottom: number, top: number, chamfer = 0.035): LatheGeometry {
  return new LatheGeometry([
    new Vector2(0, bottom),
    new Vector2(radius - chamfer, bottom),
    new Vector2(radius, bottom + chamfer),
    new Vector2(radius, top - chamfer),
    new Vector2(radius - chamfer, top),
    new Vector2(0, top),
  ], 96);
}

function ringGeometry(inner: number, outer: number, height: number) {
  const shape = new Shape();
  shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
  const hole = new Path();
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geometry = new ExtrudeGeometry(shape, {
    depth: height - 0.02,
    bevelEnabled: true,
    bevelSize: 0.01,
    bevelThickness: 0.01,
    bevelSegments: 2,
    curveSegments: 72,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0.01, 0);
  return geometry;
}

interface RoundBaseplateProps {
  /** Radius of the lower (dark) tier. */
  outerRadius: number;
  /** Radius of the upper (light) tier. */
  upperRadius: number;
  /** Studs are generated on the 0.8 grid while they stay inside this radius. */
  studRadius: number;
  /** Return true to hold the automatic ring rotation (e.g. while a block is focused). */
  pauseWhen?: (state: PortfolioState) => boolean;
  spinSpeed?: number;
  upperColor?: string;
  lowerColor?: string;
}

/** Stepped circular baseplate. The top face of the upper tier sits at local y = 0. */
export function RoundBaseplate({
  outerRadius, upperRadius, studRadius, pauseWhen, spinSpeed = 0.14,
  upperColor = '#d1d5db', lowerColor = '#4b5563',
}: RoundBaseplateProps) {
  const studs = useRef<InstancedMesh>(null);
  const ringStuds = useRef<InstancedMesh>(null);
  const ring = useRef<Group>(null);
  const speed = useRef(0);

  const geometries = useMemo(() => ({
    upper: tierGeometry(upperRadius, -PLATE_HEIGHT, 0),
    lower: tierGeometry(outerRadius, -PLATE_HEIGHT * 2, -PLATE_HEIGHT),
    ring: ringGeometry(upperRadius + 0.12, outerRadius - 0.12, 0.1),
  }), [outerRadius, upperRadius]);

  const gridPositions = useMemo(() => {
    const limit = Math.ceil(studRadius / STUD_PITCH);
    const points: [number, number][] = [];
    for (let x = -limit; x <= limit; x++) {
      for (let z = -limit; z <= limit; z++) {
        if (Math.hypot(x * STUD_PITCH, z * STUD_PITCH) <= studRadius) points.push([x * STUD_PITCH, z * STUD_PITCH]);
      }
    }
    return points;
  }, [studRadius]);

  const ringRadius = (upperRadius + outerRadius) / 2;
  const ringCount = Math.round((Math.PI * 2 * ringRadius) / 0.62);

  useEffect(() => () => {
    geometries.upper.dispose();
    geometries.lower.dispose();
    geometries.ring.dispose();
  }, [geometries]);

  useLayoutEffect(() => {
    const matrix = new Matrix4();
    gridPositions.forEach(([x, z], index) => {
      studs.current?.setMatrixAt(index, matrix.makeTranslation(x, 0, z));
    });
    if (studs.current) {
      studs.current.instanceMatrix.needsUpdate = true;
      studs.current.computeBoundingSphere();
    }

    const color = new Color();
    const scale = new Matrix4();
    for (let index = 0; index < ringCount; index++) {
      const angle = (index / ringCount) * Math.PI * 2;
      matrix.makeTranslation(Math.cos(angle) * ringRadius, 0.1, Math.sin(angle) * ringRadius);
      matrix.multiply(scale.makeScale(0.6, 0.6, 0.6));
      ringStuds.current?.setMatrixAt(index, matrix);
      ringStuds.current?.setColorAt(index, color.set(PALETTE[index % PALETTE.length]));
    }
    if (ringStuds.current) {
      ringStuds.current.instanceMatrix.needsUpdate = true;
      if (ringStuds.current.instanceColor) ringStuds.current.instanceColor.needsUpdate = true;
      ringStuds.current.computeBoundingSphere();
    }
  }, [gridPositions, ringCount, ringRadius]);

  useStopMotionFrame((_, delta, reduced) => {
    if (!ring.current || reduced || spinSpeed === 0) return;
    const state = usePortfolioStore.getState();
    const paused = pauseWhen ? pauseWhen(state) : false;
    const elapsed = Math.min(delta, 0.25);
    speed.current = MathUtils.damp(speed.current, paused ? 0 : spinSpeed, 3.2, elapsed);
    ring.current.rotation.y += speed.current * elapsed;
  });

  return (
    <group>
      <mesh geometry={geometries.lower} castShadow receiveShadow>
        <meshPhysicalMaterial color={lowerColor} {...ABS_FINISH} />
      </mesh>
      <mesh geometry={geometries.upper} castShadow receiveShadow>
        <meshPhysicalMaterial color={upperColor} {...ABS_FINISH} />
      </mesh>
      <instancedMesh ref={studs} args={[studGeometry, undefined, gridPositions.length]} castShadow receiveShadow>
        <meshPhysicalMaterial color={upperColor} {...ABS_FINISH} />
      </instancedMesh>
      <group ref={ring} position-y={-PLATE_HEIGHT}>
        <mesh geometry={geometries.ring} castShadow receiveShadow>
          <meshPhysicalMaterial color="#9ca3af" {...ABS_FINISH} />
        </mesh>
        <instancedMesh ref={ringStuds} args={[studGeometry, undefined, ringCount]} castShadow receiveShadow>
          <meshPhysicalMaterial color="#ffffff" {...ABS_FINISH} />
        </instancedMesh>
      </group>
    </group>
  );
}
