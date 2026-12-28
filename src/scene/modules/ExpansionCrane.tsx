import { useRef } from 'react';
import type { Group, Mesh } from 'three';
import type { Vec3Tuple } from '../../data/projects';
import { Build, explodeLift, Snap } from '../kit/Build';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import { spring, stepSpring, useMotionFrame } from '../motion/motion';
import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { useModuleMotion } from './ModuleShell';

/** Direction the jib faces (towards the free slot) when at rest. */
const REST_YAW = -1.14;
const MAST_TOP = 27;
/** Explode anchors (plates) of the four lattice sections: two lowest share a band. */
const SECTION_ANCHORS = [10, 10, 17, 24];

/** Ballasted base and lattice mast, built section by section. */
const MAST = moc((m) => {
  m.hold(2).step(1).box(-1, 0, -1.5, 4, 1, 3, C.gunmetal);
  m.step(2).box(1.2, 1, -1.5, 1.6, 2, 3, C.darkGray).tile(1.2, 3, -1.5, 1.6, 3, C.yellow);
  m.box(-0.8, 1, -0.8, 1.6, 1, 1.6, C.black, { studs: false });
  for (let section = 0; section < 4; section++) {
    const y = 2 + section * 6;
    // Lower two sections share a band, then one band per upper section.
    const lattice = m.hold(SECTION_ANCHORS[section]).step(3 + section);
    for (const x of [-0.6, 0.6]) {
      for (const z of [-0.6, 0.6]) lattice.bar([x, y, z], [x, y + 6, z], C.yellow, { radius: 0.022 });
    }
    const flip = section % 2 ? 1 : -1;
    for (const z of [-0.6, 0.6]) lattice.bar([-0.6 * flip, y, z], [0.6 * flip, y + 6, z], C.yellow, { radius: 0.012 });
    for (const x of [-0.6, 0.6]) lattice.bar([x, y, -0.6 * flip], [x, y + 6, 0.6 * flip], C.yellow, { radius: 0.012 });
    lattice.box(-0.75, y + 5.6, -0.75, 1.5, 0.6, 1.5, C.gunmetal, { studs: false });
  }
  // Access ladder: each stretch travels with the lattice section it is bolted to.
  const sectionAt = (y: number) => Math.min(3, Math.floor((y - 2) / 6));
  for (const x of [-0.3, 0.3]) {
    for (let section = 0; section < 4; section++) {
      m.hold(SECTION_ANCHORS[section]).step(7).bar([x, 2 + section * 6, 0.95], [x, 2 + (section + 1) * 6, 0.95], C.pearl, { finish: 'metal', radius: 0.01 });
    }
  }
  for (let rung = 0; rung < 11; rung++) {
    const y = 3 + rung * 2;
    m.hold(SECTION_ANCHORS[sectionAt(y)]).step(7).bar([-0.3, y, 0.95], [0.3, y, 0.95], C.pearl, { finish: 'metal', radius: 0.008 });
  }
  m.hold(SECTION_ANCHORS[3]).step(7).round(-1, MAST_TOP - 1, -1, 2, 1, C.black, { studs: false });
}, { bands: 4, liftScale: 0.75 });

/** Rotating head: cab, jib, counter-jib with stacked weights and tie rods. */
const HEAD = moc((m) => {
  // The slewing head, jib and counter-jib travel as one rigid sub-assembly.
  m.hold(1).step(8).round(-1.1, 0, -1.1, 2.2, 1, C.pearl, { finish: 'metal', studs: false });
  m.box(-1, 1, -0.8, 2, 1, 1.6, C.yellow, { studs: false });
  // Cab with glazing.
  m.step(9).box(-0.6, 0.4, 0.8, 1.6, 1.2, 1.6, C.yellow, { studs: false });
  m.box(-0.6, 1.6, 0.8, 0.25, 3.4, 1.6, C.yellow, { studs: false }).box(-0.35, 1.6, 0.9, 1.35, 3.4, 1.45, C.transBlue, { finish: 'trans', studs: false });
  m.tile(-0.7, 5, 0.75, 1.8, 1.7, C.black);
  // Jib: two top chords, one bottom chord, zig-zag web.
  m.step(10);
  for (const z of [-0.35, 0.35]) m.bar([0, 6, z], [8.2, 4.8, z], C.yellow, { radius: 0.022 });
  m.bar([0, 2, 0], [8.2, 3.4, 0], C.yellow, { radius: 0.026 });
  for (let index = 0; index < 8; index++) {
    const x = 0.2 + index;
    for (const z of [-0.35, 0.35]) {
      m.bar([x, 2 + x * 0.17, 0], [x + 0.5, 6 - x * 0.146, z], C.yellow, { radius: 0.01 });
      m.bar([x + 0.5, 6 - x * 0.146, z], [x + 1, 2.2 + x * 0.17, 0], C.yellow, { radius: 0.01 });
    }
  }
  m.tile(8, 3.2, -0.45, 0.5, 0.9, C.red, {}, 1.8);
  // Counter-jib and ballast.
  m.step(11).box(-3.6, 2.4, -0.5, 2.6, 0.8, 1, C.yellow, { studs: false });
  m.box(-3.6, 3.2, -0.8, 0.8, 3, 1.6, C.darkGray, { studs: false }).box(-2.7, 3.2, -0.8, 0.8, 3, 1.6, C.gray, { studs: false });
  // Apex and stays.
  m.step(12).bar([-0.4, 2, 0], [0, 11, 0], C.yellow, { radius: 0.028 }).bar([0.5, 2, 0], [0, 11, 0], C.yellow, { radius: 0.028 });
  m.bar([0, 11, 0], [6.4, 5.1, 0], C.gunmetal, { radius: 0.008 }).bar([0, 11, 0], [-3.2, 6, 0], C.gunmetal, { radius: 0.008 });
});

/** Exploded rise of the layers each sub-assembly stands on. */
const MAST_LIFT = explodeLift(MAST, MAST_TOP + 1);
const HEAD_LIFT = explodeLift(HEAD, 1);

const TROLLEY = moc((m) => {
  m.box(-0.55, -0.4, -0.55, 1.1, 1, 1.1, C.black, { studs: false });
  for (const x of [-0.45, 0.45]) m.disc(x, 0.6, 0.6, 0.4, 0.15, C.pearl, { finish: 'metal' });
});

const HOOK = moc((m) => {
  m.box(-0.45, -1.6, -0.35, 0.9, 1.6, 0.7, C.yellow, { studs: false }).tile(-0.45, -2, -0.35, 0.9, 0.7, C.black);
  m.ring(0, -3.1, 0, 0.7, C.lightGray, { finish: 'chrome', radius: 0.016 });
  for (const x of [-0.9, 0.9]) m.bar([0, -3.8, 0], [x, -6.6, 0], C.gunmetal, { radius: 0.007 });
  m.box(-1, -9.6, -0.5, 2, 3, 1, C.blue);
});

export function ExpansionCrane({ position }: { position: Vec3Tuple }) {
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
    stepSpring(yaw, REST_YAW + [0, 0.32, 0.32, -0.12][job], delta, 14, 6.5);
    stepSpring(reach, [6.6, 6.6, 4.4, 5.4][job], delta, 24, 8.5);
    stepSpring(length, active ? [6, 4, 7, 3][job] : [3.2, 3.2, 4.4, 3.2][job], delta, 40, 10);
    swing.velocity -= (yaw.velocity + reach.velocity * 0.12 - previousVelocity) * 0.35;
    stepSpring(swing, 0, delta, 26, 1.6);
    if (turntable.current) turntable.current.rotation.y = yaw.value;
    if (trolley.current) trolley.current.position.x = reach.value * U;
    const drop = length.value * PLATE;
    if (cable.current) {
      cable.current.scale.y = drop;
      cable.current.position.y = -drop / 2;
    }
    if (hoist.current) {
      hoist.current.position.y = -drop;
      hoist.current.rotation.z = swing.value;
    }
  });

  return (
    <group position={position}>
      <Build pieces={MAST} />
      <Snap step={8} position={[0, MAST_TOP * PLATE, 0]} drop={1} lift={MAST_LIFT}>
        <group ref={turntable} rotation-y={REST_YAW}>
          <Build pieces={HEAD} />
          <Snap step={12} lift={HEAD_LIFT}>
            <LegoLightFixture variant="stud" position={[0, 11 * PLATE, 0]} scale={0.6} />
            <group ref={trolley} position={[6 * U, 2.4 * PLATE, 0]}>
              <Build pieces={TROLLEY} />
              <mesh ref={cable} castShadow>
                <cylinderGeometry args={[0.006, 0.006, 1, 6]} />
                <meshStandardMaterial color="#59616d" metalness={0.8} roughness={0.35} />
              </mesh>
              <group ref={hoist}>
                <Build pieces={HOOK} />
              </group>
            </group>
          </Snap>
        </group>
      </Snap>
    </group>
  );
}
