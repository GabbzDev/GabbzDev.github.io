import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { useStopMotionFrame } from '../animation/stopMotion';
import { useRef } from 'react';
import type { Group, Mesh } from 'three';
import type { Vec3Tuple } from '../../data/projects';
import { ProceduralBrick } from '../primitives/ProceduralBrick';
import { PLATE_HEIGHT } from '../primitives/legoMetrics';
import {
  CHARCOAL, Cylinder, GRAPHITE, LEGO_YELLOW, Part, Rod, STEEL,
} from './moduleParts';

const MAST_HEIGHT = 1.9;
const MAST_HALF = 0.12;
const JIB_LENGTH = 1.65;
const COUNTER_LENGTH = 0.6;
const JIB_TOP = 0.28;
const JIB_BOTTOM = 0.08;
/** Direction the jib faces (towards the free slot) when at rest. */
const REST_YAW = -1.14;

const MAST_LEVELS = [0, 0.38, 0.76, 1.14, 1.52, 1.9];

const PEAK: Vec3Tuple = [0, 0.64, 0];
const JIB_TIP: Vec3Tuple = [JIB_LENGTH - 0.05, JIB_TOP, 0];
const COUNTER_TIP: Vec3Tuple = [-COUNTER_LENGTH + 0.05, JIB_TOP - 0.1, 0];

const JIB_STEPS = 7;
const JIB_ZIGZAG: [Vec3Tuple, Vec3Tuple][] = Array.from({ length: JIB_STEPS }, (_, index) => {
  const start = 0.1 + (index * (JIB_LENGTH - 0.2)) / JIB_STEPS;
  const end = 0.1 + ((index + 1) * (JIB_LENGTH - 0.2)) / JIB_STEPS;
  return index % 2 === 0
    ? [[start, JIB_BOTTOM, 0], [end, JIB_TOP, 0]]
    : [[start, JIB_TOP, 0], [end, JIB_BOTTOM, 0]];
});

const MAST_BRACES: [Vec3Tuple, Vec3Tuple][] = MAST_LEVELS.slice(0, -1).flatMap((level, index) => {
  const next = MAST_LEVELS[index + 1];
  const flip = index % 2 === 0 ? 1 : -1;
  return [
    [[-MAST_HALF * flip, level, MAST_HALF], [MAST_HALF * flip, next, MAST_HALF]],
    [[-MAST_HALF * flip, level, -MAST_HALF], [MAST_HALF * flip, next, -MAST_HALF]],
  ] as [Vec3Tuple, Vec3Tuple][];
});

const MAST_POSTS: Vec3Tuple[] = [[-MAST_HALF, 0, -MAST_HALF], [MAST_HALF, 0, -MAST_HALF], [-MAST_HALF, 0, MAST_HALF], [MAST_HALF, 0, MAST_HALF]];

/**
 * Articulated yellow LEGO crane: the turntable slews, the trolley runs along the jib, the
 * hoist cable pays out and the hanging block swings like a pendulum.
 * Local origin sits at the centre of the crane's footprint, on top of the baseplate studs.
 */
export function ExpansionCrane({ position }: { position: Vec3Tuple }) {
  const turntable = useRef<Group>(null);
  const trolley = useRef<Group>(null);
  const hoist = useRef<Group>(null);
  const cable = useRef<Mesh>(null);
  const payload = useRef<Group>(null);

  useStopMotionFrame((sample, _, reduced) => {
    const time = reduced ? 0 : sample;
    if (turntable.current) turntable.current.rotation.y = REST_YAW + Math.sin(time * 0.42) * 0.3;
    if (trolley.current) trolley.current.position.x = 1.28 + Math.sin(time * 0.37 + 1) * 0.16;
    const length = 0.34 + Math.sin(time * 0.8) * 0.07;
    if (cable.current) {
      cable.current.scale.y = length;
      cable.current.position.y = -length / 2;
    }
    if (hoist.current) {
      hoist.current.position.y = -length;
      hoist.current.rotation.z = Math.sin(time * 1.35) * 0.07;
      hoist.current.rotation.x = Math.sin(time * 1.1 + 0.8) * 0.06;
    }
    if (payload.current) payload.current.rotation.y = Math.sin(time * 0.5) * 0.25;
  });

  return (
    <group position={position}>
      <ProceduralBrick width={2} depth={1} height={PLATE_HEIGHT} position-x={0.2} color={LEGO_YELLOW} flatTop />
      <group position-y={PLATE_HEIGHT}>
        {MAST_POSTS.map(([x, , z]) => (
          <Part key={`${x}${z}`} size={[0.06, MAST_HEIGHT, 0.06]} color={LEGO_YELLOW} position={[x, MAST_HEIGHT / 2, z]} radius={0.015} />
        ))}
        {MAST_LEVELS.map((level) => (
          <group key={level} position-y={level}>
            <Part size={[MAST_HALF * 2 + 0.06, 0.04, 0.04]} color={LEGO_YELLOW} position-z={MAST_HALF} radius={0.01} />
            <Part size={[MAST_HALF * 2 + 0.06, 0.04, 0.04]} color={LEGO_YELLOW} position-z={-MAST_HALF} radius={0.01} />
            <Part size={[0.04, 0.04, MAST_HALF * 2 + 0.06]} color={LEGO_YELLOW} position-x={MAST_HALF} radius={0.01} />
            <Part size={[0.04, 0.04, MAST_HALF * 2 + 0.06]} color={LEGO_YELLOW} position-x={-MAST_HALF} radius={0.01} />
          </group>
        ))}
        {MAST_BRACES.map(([from, to], index) => (
          <Rod key={index} from={from} to={to} radius={0.012} color="#d9a900" />
        ))}

        <group position-y={MAST_HEIGHT}>
          <Cylinder radius={0.22} height={0.07} color={GRAPHITE} position-y={0.035} segments={24} />
          <group ref={turntable} position-y={0.07}>
            <Part size={[0.3, 0.24, 0.28]} color={LEGO_YELLOW} position={[0.05, 0.12, 0.22]} radius={0.04} />
            <Part size={[0.2, 0.12, 0.012]} color="#7fc0ff" position={[0.12, 0.15, 0.366]} radius={0.01} />
            <Part size={[JIB_LENGTH, 0.04, 0.04]} color={LEGO_YELLOW} position={[JIB_LENGTH / 2, JIB_TOP, 0.07]} radius={0.01} />
            <Part size={[JIB_LENGTH, 0.04, 0.04]} color={LEGO_YELLOW} position={[JIB_LENGTH / 2, JIB_TOP, -0.07]} radius={0.01} />
            <Part size={[JIB_LENGTH, 0.04, 0.04]} color="#d9a900" position={[JIB_LENGTH / 2, JIB_BOTTOM, 0]} radius={0.01} />
            {JIB_ZIGZAG.map(([from, to], index) => (
              <Rod key={index} from={from} to={to} radius={0.012} color="#d9a900" />
            ))}
            <Part size={[COUNTER_LENGTH, 0.05, 0.16]} color={LEGO_YELLOW} position={[-COUNTER_LENGTH / 2, JIB_TOP - 0.1, 0]} radius={0.015} />
            <ProceduralBrick position={[-0.42, JIB_TOP - 0.07, 0]} width={2} depth={1} height={0.64} scale={0.34} color="#6b7280" />
            <Rod from={[0, JIB_TOP, 0]} to={PEAK} radius={0.025} color={LEGO_YELLOW} />
            <LegoLightFixture variant="stud" position={PEAK} scale={0.72} />
            <Rod from={PEAK} to={JIB_TIP} radius={0.007} color={STEEL} />
            <Rod from={PEAK} to={COUNTER_TIP} radius={0.007} color={STEEL} />
            <Part size={[0.05, 0.05, 0.05]} color={CHARCOAL} position={PEAK} radius={0.01} />

            <group ref={trolley} position={[1.28, JIB_BOTTOM - 0.03, 0]}>
              <Part size={[0.14, 0.06, 0.13]} color={CHARCOAL} radius={0.015} />
              <group position-y={-0.03}>
                <mesh ref={cable} castShadow>
                  <cylinderGeometry args={[0.008, 0.008, 1, 6]} />
                  <meshPhysicalMaterial color={STEEL} metalness={0.8} roughness={0.35} />
                </mesh>
                <group ref={hoist}>
                  <Part size={[0.1, 0.08, 0.08]} color={LEGO_YELLOW} position-y={-0.04} radius={0.02} />
                  <mesh position-y={-0.1} rotation-x={Math.PI / 2}>
                    <torusGeometry args={[0.035, 0.009, 8, 16, Math.PI * 1.5]} />
                    <meshPhysicalMaterial color={STEEL} metalness={0.85} roughness={0.3} />
                  </mesh>
                  <group ref={payload} position-y={-0.34}>
                    <Rod from={[0, 0.2, 0]} to={[-0.12, 0, 0]} radius={0.005} color={STEEL} />
                    <Rod from={[0, 0.2, 0]} to={[0.12, 0, 0]} radius={0.005} color={STEEL} />
                    <ProceduralBrick width={2} depth={1} height={0.64} scale={0.34} color="#9ca3af" />
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
