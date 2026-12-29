import { useRef } from 'react';
import type { Group, Mesh } from 'three';
import { Build, Snap } from '../kit/Build';
import type { Volume } from '../kit/explode';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import type { Moc } from '../kit/pieces';
import { spring, stepSpring, useMotionFrame } from '../motion/motion';
import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { useModuleMotion } from './ModuleShell';

const S = { studs: false };
/** Mast axis in module space (studs, plates, studs): it stands on the slab, behind the landing pad. */
export const CRANE_AT: [number, number, number] = [-2, 1, -3];
/** Lattice sections of 6 plates on a 4-plate footing. */
const FOOTING = 4;
const SECTION = 6;
const MAST_TOP = FOOTING + SECTION * 4;
/** Direction the jib faces (over the landing pad) when at rest. */
const REST_YAW = -1.03;
/** Underside of the jib's lower chords, above the slewing ring. */
const JIB_Y = 3;

/** Square Technic lattice: four legs, crossed braces and a collar plate that closes the section. */
function lattice(m: Moc, index: number) {
  const y = FOOTING + index * SECTION;
  const top = y + SECTION - 1;
  const flip = index % 2 ? 1 : -1;
  for (const x of [-0.75, 0.75]) for (const z of [-0.75, 0.75]) m.bar([x, y, z], [x, top, z], C.yellow, { radius: 0.028 });
  for (const side of [-0.75, 0.75]) {
    m.bar([-0.75 * flip, y, side], [0.75 * flip, top, side], C.yellow, { radius: 0.014 });
    m.bar([side, y, -0.75 * flip], [side, top, 0.75 * flip], C.yellow, { radius: 0.014 });
  }
  m.box(-1, top, -1, 2, 1, 2, index % 2 ? C.gunmetal : C.yellow, S);
}

/** Ballasted footing and the two lower sections. */
export const MAST_LOWER = moc((m) => {
  m.step(1).box(-2, 0, -2, 4, 1, 4, C.gunmetal);
  m.step(2).box(-2, 1, -2, 1, 2, 4, C.darkGray, S).box(1, 1, -2, 1, 2, 4, C.darkGray, S);
  m.box(-1, 1, -1, 2, 2, 2, C.black, S).box(-1, 3, -1, 2, 1, 2, C.gunmetal, S);
  m.step(3);
  for (const x of [-2, 1]) m.tile(x, 3, -2, 1, 4, C.yellow);
  lattice(m.step(4), 0);
  lattice(m.step(5), 1);
});

export const MAST_UPPER = moc((m) => {
  lattice(m.step(6), 2);
  lattice(m.step(7), 3);
});

/** Slewing platform: cab, A-frame, triangular jib and counter-jib with ballast. */
const HEAD = moc((m) => {
  m.step(8).round(-1.25, 0, -1.25, 2.5, 1, C.pearl, { finish: 'metal', studs: false });
  m.step(9).box(-2, 1, -1, 4, 1, 2, C.yellow, S);
  // Cab beside the mast.
  m.box(-1, 1, 1, 2, 1, 2, C.yellow, S).box(-1, 2, 1, 0.4, 4, 2, C.yellow, S);
  m.step(10).box(-0.6, 2, 1.1, 1.6, 4, 1.8, C.transBlue, { ...S, finish: 'trans' });
  m.step(11).tile(-1, 6, 1, 2, 2, C.gunmetal);
  // Jib: two lower chords, one upper chord and a zig-zag web.
  m.step(10).box(1, 2, -0.7, 1, 1, 1.4, C.gunmetal, S);
  for (const z of [-0.5, 0.5]) m.bar([1, JIB_Y + 0.4, z], [9, JIB_Y + 0.4, z], C.yellow, { radius: 0.026 });
  m.bar([0, JIB_Y + 4.4, 0], [8.5, JIB_Y + 2.6, 0], C.yellow, { radius: 0.026 });
  const crown = (x: number) => JIB_Y + 4.4 - x * 0.212;
  for (let x = 1; x < 8; x++) {
    for (const z of [-0.5, 0.5]) {
      m.bar([x, JIB_Y + 0.4, z], [x + 0.5, crown(x + 0.5), 0], C.yellow, { radius: 0.012 });
      m.bar([x + 0.5, crown(x + 0.5), 0], [x + 1, JIB_Y + 0.4, z], C.yellow, { radius: 0.012 });
    }
  }
  m.box(8.5, JIB_Y, -0.75, 0.5, 3, 1.5, C.red, S);
  // Counter-jib and ballast.
  m.step(11).box(-5, 1, -0.5, 3, 1, 1, C.yellow, S);
  m.step(12).box(-5, 2, -1, 1, 4, 2, C.darkGray, S).box(-4, 2, -1, 1, 4, 2, C.gray, S);
  // A-frame and stays.
  for (const x of [-1, 1]) m.step(11).bar([x, 2, 0], [0, 11, 0], C.yellow, { radius: 0.03 });
  m.step(12).box(-0.5, 11, -0.5, 1, 1, 1, C.gunmetal, S);
  m.bar([0, 11, 0], [6.5, crown(6.5), 0], C.gunmetal, { radius: 0.01 }).bar([0, 11, 0], [-4, 6, 0], C.gunmetal, { radius: 0.01 });
});

const TROLLEY = moc((m) => {
  m.box(-0.6, -1, -0.7, 1.2, 1, 1.4, C.gunmetal, S);
  for (const x of [-0.35, 0.35]) m.disc(x, -0.4, 0.76, 0.42, 0.12, C.lightGray, { finish: 'chrome' });
});

const HOOK_LOAD = 6.2;
/** Hook block, eye and the brick it carries (origin at the end of the cable). */
const HOOK = moc((m) => {
  m.box(-0.45, -1.4, -0.35, 0.9, 1.4, 0.7, C.yellow, S).ring(0, -2.1, 0, 0.55, C.lightGray, { finish: 'chrome', radius: 0.016 });
  for (const x of [-0.8, 0.8]) m.bar([0, -2.7, 0], [x, -HOOK_LOAD + 1.9, 0], C.gunmetal, { radius: 0.008 });
  m.box(-1, -HOOK_LOAD - 1, -0.5, 2, 3, 1, C.azure);
});

const HEAD_Y = CRANE_AT[1] + MAST_TOP;
/** Space swept by the slewing head and, over the pad, by its load. */
export const HEAD_VOLUMES: Volume[] = [
  [CRANE_AT[0] - 5, HEAD_Y, CRANE_AT[2] - 5, CRANE_AT[0] + 3, HEAD_Y + 14, CRANE_AT[2] + 3],
  [-1, HEAD_Y - 14, -0.5, 4, HEAD_Y + 6, 5],
];

export function CraneHead() {
  const motion = useModuleMotion();
  const turntable = useRef<Group>(null);
  const trolley = useRef<Group>(null);
  const hoist = useRef<Group>(null);
  const cable = useRef<Mesh>(null);
  const yaw = useRef(spring(REST_YAW)).current;
  const reach = useRef(spring(6)).current;
  const length = useRef(spring(3)).current;
  const swing = useRef(spring()).current;

  useMotionFrame((time, delta, reduced) => {
    // Works in distinct moves (slew, run the trolley, lower) with the load swinging after each.
    const active = !reduced && Math.max(motion.hover, motion.select) > 0.5;
    const job = reduced ? 0 : Math.floor(time / (active ? 1.6 : 4.5)) % 4;
    const previousVelocity = yaw.velocity + reach.velocity * 0.12;
    stepSpring(yaw, REST_YAW + (job === 0 ? 0 : job === 3 ? -0.12 : 0.22), delta, 14, 6.5);
    stepSpring(reach, job === 2 ? 4.8 : job === 3 ? 5.4 : 6.2, delta, 24, 8.5);
    stepSpring(length, active ? (job === 2 ? 6 : job === 0 ? 5 : 3) : job === 2 ? 4 : 3, delta, 40, 10);
    swing.velocity -= (yaw.velocity + reach.velocity * 0.12 - previousVelocity) * 0.35;
    stepSpring(swing, 0, delta, 26, 1.6);
    if (turntable.current) turntable.current.rotation.y = yaw.value;
    if (trolley.current) trolley.current.position.x = reach.value * U;
    const drop = length.value * PLATE;
    if (cable.current) {
      cable.current.scale.y = drop;
      cable.current.position.y = -PLATE - drop / 2;
    }
    if (hoist.current) {
      hoist.current.position.y = -PLATE - drop;
      hoist.current.rotation.z = swing.value;
    }
  });

  return (
    <Snap step={8} position={[0, MAST_TOP * PLATE, 0]} drop={1}>
      <group ref={turntable} rotation-y={REST_YAW}>
        <Build pieces={HEAD} rigid />
        <Snap step={13}>
          <LegoLightFixture variant="stud" position={[0, 12 * PLATE, 0]} scale={0.6} />
          <group ref={trolley} position={[6 * U, JIB_Y * PLATE, 0]}>
            <Build pieces={TROLLEY} rigid />
            <mesh ref={cable} castShadow>
              <cylinderGeometry args={[0.007, 0.007, 1, 6]} />
              <meshStandardMaterial color="#59616d" metalness={0.8} roughness={0.35} />
            </mesh>
            <group ref={hoist}>
              <Build pieces={HOOK} rigid />
            </group>
          </group>
        </Snap>
      </group>
    </Snap>
  );
}
