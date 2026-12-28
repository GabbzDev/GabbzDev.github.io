import { useEffect, useMemo, useRef } from 'react';
import type { Group, Mesh } from 'three';
import { Build, createMaterial, explodeLift, Lift, Snap } from '../kit/Build';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import { spring, stepSpring, useMotionFrame } from '../motion/motion';
import { useModuleMotion } from './ModuleShell';
import type { ModuleProps } from './moduleLayout';
import { METAL_FINISH } from './moduleParts';

/** Plate height of the front fan bay / ports (middle band of the server). */
const FRONT_ANCHOR = 5;
/** Plate height of the top deck the arena stands on. */
const DECK_ANCHOR = 10.5;
const BASE_BOTTOM = -0.6;
const BASE_TOP = BASE_BOTTOM + 12 * PLATE;
const LAYER_TRAVEL = 0.62;

/** Server chassis (8x12 studs): the authoritative logic half of the module. */
const SERVER = moc((m) => {
  m.hold(0.5).step(0).box(-4, 0, -6, 8, 1, 12, C.black, { studs: false });
  for (const [index, y] of [1, 4, 7].entries()) {
    // One course per band: base, middle, top.
    const course = m.hold(y + 1.5).step(1 + index);
    for (const x of [-4, 3]) for (const z of [-6, 5]) course.box(x, y, z, 1, 3, 1, C.gunmetal, { studs: false });
    course.box(-3.6, y, -5.6, 7.2, 3, 11.2, index === 1 ? C.darkGray : '#262d3a', { studs: false });
  }
  // Ribbed flanks and the front fan bay / port row ride with the middle course.
  m.hold(FRONT_ANCHOR).step(4);
  for (const x of [-4, 3.5]) {
    for (let slat = 0; slat < 7; slat++) m.box(x, 2, -4.3 + slat * 1.3, 0.5, 6.5, 0.6, C.black, { studs: false });
  }
  // Front: fan bay, port row, patch cables.
  m.step(5).box(-3, 1.5, 5.6, 3.6, 8, 0.3, C.black, { studs: false });
  m.ring(-1.2, 5.5, 6, 3, C.pearl, { finish: 'metal' });
  for (const x of [-2.6, 0.2]) for (const y of [2.4, 8.6]) m.disc(x, y, 5.95, 0.35, 0.2, C.lightGray, { finish: 'chrome' });
  m.step(6).box(1, 6.4, 5.6, 2.4, 3, 0.35, C.gunmetal, { studs: false });
  m.box(1, 2, 5.6, 2.4, 3.4, 0.35, C.gunmetal, { studs: false });
  for (const [x, color] of [[1.25, C.yellow], [2, C.blue], [2.75, C.green]] as const) {
    m.box(x, 2.7, 5.9, 0.5, 1.4, 0.2, C.black, { studs: false });
    m.bar([x + 0.25, 3.4, 6], [x + 0.25, 1.6, 6.9], color).bar([x + 0.25, 1.6, 6.9], [x - 1, 0.6, 6.4], color);
  }
  // Top deck and guide sockets.
  m.hold(10.5).step(7).tile(-4, 10, -6, 4, 1, C.green).tile(0, 10, -6, 4, 1, C.green);
  m.tile(-4, 10, 5, 3, 1, C.green).grille(-1, 10, 5, 2, 1, C.pearl, { finish: 'metal' }).tile(1, 10, 5, 3, 1, C.green);
  m.box(-4, 10, -5, 1, 1, 10, C.gunmetal, { studs: false }).box(3, 10, -5, 1, 1, 10, C.gunmetal, { studs: false });
  // Guide sockets the arena lifts out of.
  m.step(8);
  for (const x of [-3, 2]) for (const z of [-5, 3]) m.round(x, 11, z, 1, 1, C.pearl, { studs: false });
});

/** Exploded rise of the arena (one band above the server deck). */
const ARENA_LIFT = explodeLift(SERVER, 12.5);
const DECK_LIFT = explodeLift(SERVER, DECK_ANCHOR);
const TOWER_ANCHOR = 7;
const GATE_ANCHOR = 11;

/** Terraced voxel arena: stone rim, grass tiers, dirt path, lava and water channels. */
const ARENA = moc((m) => {
  // Ground: base plate, terraced terrain, chest and fence stay together.
  m.hold(2).step(5).box(-4, 0, -6, 8, 1, 12, C.darkGreen, { studs: false });
  m.step(6);
  const heights = [
    [3, 3, 2, 1, 1, 0, 0, 1],
    [3, 2, 1, 1, 1, 0, 0, 1],
    [2, 1, 1, 1, 1, 1, 0, 1],
    [1, 1, 1, 1, 1, 1, 0, 0],
    [1, 1, 1, 1, 1, 1, 1, 0],
    [1, 0, 1, 1, 1, 1, 1, 0],
    [0, 0, 1, 1, 1, 1, 1, 1],
    [0, 0, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 1, 1, 1, 1, 2],
    [1, 0, 0, 0, 1, 1, 2, 2],
    [2, 1, 0, 0, 1, 1, 2, 3],
    [2, 1, 1, 1, 1, 2, 3, 3],
  ];
  heights.forEach((row, j) => row.forEach((level, i) => {
    const x = i - 4;
    const z = j - 6;
    if (level === 0) {
      // Water channel: translucent tile over a dark bed.
      m.tile(x, 1, z, 1, 1, C.transBlue, { finish: 'trans' });
      return;
    }
    if (level > 1) m.box(x, 1, z, 1, (level - 1) * 1.5, 1, level > 2 ? C.gray : C.brown, { studs: false });
    const top = 1 + (level - 1) * 1.5;
    const grass = (i * 7 + j * 5) % 4;
    const color = level > 2 ? C.lightGray : grass === 0 ? C.lime : C.green;
    if ((i + j * 3) % 7 === 0 && level === 1) m.tile(x, top, z, 1, 1, C.darkTan);
    else m.box(x, top, z, 1, 1, 1, color);
  }));
  // Corner towers with crenellations and banners: one band above the ground.
  m.hold(TOWER_ANCHOR);
  for (const [x, z] of [[-4, -6], [3, -6], [-4, 5], [3, 5]] as const) {
    const base = x === -4 && z === -6 ? 5 : x === 3 && z === 5 ? 5 : 3.5;
    m.step(7).box(x, base, z, 1, 3, 1, C.gray, { studs: false });
    m.step(8).box(x, base + 3, z, 1, 3, 1, C.darkGray, { studs: false });
    m.step(9).box(x - 0.1, base + 6, z - 0.1, 1.2, 1, 1.2, C.lightGray);
    m.step(10).round(x, base + 7, z, 1, 1.5, C.transGreen, { finish: 'trans' });
  }
  // Gatehouse beam and banner across the back: the top band.
  m.hold(GATE_ANCHOR);
  m.step(9).box(-3, 10, -6, 6, 1.5, 0.8, C.darkGray, { studs: false });
  m.step(10).tile(-3, 11.5, -6, 2, 0.8, C.lightGray).box(-1, 11.5, -6, 2, 1, 0.8, C.green).tile(1, 11.5, -6, 2, 0.8, C.lightGray);
  m.box(-0.5, 7.6, -5.6, 1, 2.4, 0.25, C.green, { studs: false }).slope(-0.5, 6.4, -5.6, 1, 1.2, 0.25, C.darkGreen, 'left');
  // Scattered props: chest and fence stay on the ground.
  m.hold(2);
  m.step(11).box(1.2, 2, 1.8, 1.3, 1.6, 0.9, C.brown, { studs: false }).curve(1.2, 3.6, 1.8, 1.3, 1, 0.9, C.brown, 'front');
  m.box(1.7, 2.9, 2.65, 0.3, 0.9, 0.15, C.gold, { studs: false, finish: 'metal' });
  for (const z of [-2, -0.8, 0.4]) m.box(-3.6, 2, z, 0.35, 3, 0.35, C.brown, { studs: false });
  m.bar([-3.42, 4, -1.8], [-3.42, 4, 0.55], C.brown, { radius: 0.018 });
});

const FIGHTER = (shirt: string) => moc((m) => {
  for (const x of [-0.55, 0.05]) m.box(x, 0, -0.3, 0.5, 2.2, 0.6, C.darkBlue, { studs: false });
  m.box(-0.6, 2.2, -0.35, 1.2, 2.8, 0.7, shirt, { studs: false });
  m.tile(-0.6, 2.2, 0.3, 1.2, 0.1, C.brown);
  m.box(-0.5, 5, -0.5, 1, 2.2, 1, C.nougat, { studs: false });
  m.box(-0.55, 7.2, -0.55, 1.1, 0.8, 1.1, C.brown);
  for (const x of [-0.27, 0.13]) m.box(x, 5.9, 0.48, 0.14, 0.4, 0.06, C.black, { studs: false });
});
const FIGHTERS = [FIGHTER(C.azure), FIGHTER(C.red)];

const SWORD_ARM = (shirt: string) => moc((m) => {
  m.box(-0.2, -2.4, -0.22, 0.4, 2.6, 0.44, shirt, { studs: false });
  m.box(-0.16, -3, -0.2, 0.32, 0.7, 0.4, C.nougat, { studs: false });
  m.box(-0.35, -2.9, 0.15, 0.7, 0.45, 0.22, C.gold, { studs: false, finish: 'metal' });
  m.box(-0.13, -2.82, 0.35, 0.26, 0.3, 1.9, C.lightGray, { studs: false, finish: 'chrome' });
});
const ARMS = [SWORD_ARM(C.azure), SWORD_ARM(C.red)];

const SHIELD = moc((m) => {
  m.box(-0.2, -2.4, -0.22, 0.4, 2.6, 0.44, C.azure, { studs: false });
  m.box(-0.65, -3.4, 0.25, 1.1, 2.8, 0.25, C.gray, { studs: false }).disc(-0.1, -2, 0.55, 0.5, 0.2, C.gold, { finish: 'metal' });
});

function Fighter({ index, position }: { index: 0 | 1; position: [number, number, number] }) {
  const motion = useModuleMotion();
  const body = useRef<Group>(null);
  const swing = useRef<Group>(null);
  const arm = useRef(spring(-0.4)).current;
  const lunge = useRef(spring()).current;

  useMotionFrame((time, delta, reduced) => {
    if (!body.current || !swing.current) return;
    const duel = reduced ? 0 : Math.max(motion.hover, motion.select);
    // Turn-based exchange: wind up, strike, recover. Idle fighters hold their guard.
    const beat = (time * (duel > 0.5 ? 1.5 : 0.45) + index * 0.5) % 1;
    const goal = beat < 0.18 ? -2.3 : beat < 0.3 ? -0.2 : -0.7;
    stepSpring(arm, reduced ? -0.7 : goal, delta, 260, 17);
    stepSpring(lunge, !reduced && beat >= 0.18 && beat < 0.4 ? 0.09 : 0, delta, 200, 16);
    swing.current.rotation.x = arm.value;
    body.current.position.z = lunge.value;
  });

  return (
    <group position={position} rotation-y={index ? Math.PI : 0}>
      <group ref={body}>
        <Build pieces={FIGHTERS[index]} />
        <group ref={swing} position={[0.8 * U, 4.7 * PLATE, 0]}>
          <Build pieces={ARMS[index]} />
        </group>
        {index === 0 && (
          <group position={[-0.8 * U, 4.7 * PLATE, 0]} rotation-x={-0.3}>
            <Build pieces={SHIELD} />
          </group>
        )}
      </group>
    </group>
  );
}

const CRYSTALS = [
  { color: C.transBlue, at: [-2.6, 4.2], height: 8 },
  { color: C.transPurple, at: [2.6, -3.6], height: 10 },
];

/** Gem on a rod: it rises out of its socket and turns only while the module is inspected. */
function Crystal({ color, at, height }: (typeof CRYSTALS)[number]) {
  const motion = useModuleMotion();
  const gem = useRef<Mesh>(null);
  const rise = useRef(spring()).current;
  const materials = useMemo(() => [createMaterial(color, 'trans'), createMaterial(C.pearl, 'metal')], [color]);

  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials]);
  useMotionFrame((_, delta, reduced) => {
    if (!gem.current) return;
    const active = reduced ? 0 : Math.max(motion.hover, motion.select);
    stepSpring(rise, active > 0.5 ? 1 : 0, delta, 120, 10);
    gem.current.position.y = height * PLATE + rise.value * 0.18;
    gem.current.rotation.y += delta * active * 2.2;
    materials[0].emissiveIntensity = (0.3 + rise.value * 1.2) * (1 - 0.7 * motion.dim);
  });

  return (
    <group position={[at[0] * U, 0, at[1] * U]}>
      <mesh material={materials[1]} position-y={height * PLATE * 0.55} castShadow>
        <cylinderGeometry args={[0.022, 0.03, height * PLATE * 0.7, 8]} />
      </mesh>
      <mesh ref={gem} material={materials[0]} scale={[0.75, 1.3, 0.75]}>
        <octahedronGeometry args={[0.12, 0]} />
      </mesh>
    </group>
  );
}

function ServerFan() {
  const blades = useRef<Group>(null);
  const motion = useModuleMotion();
  useMotionFrame((_, delta, reduced) => {
    // Spins up under load (hover / focus).
    if (blades.current && !reduced) blades.current.rotation.z -= delta * (1.2 + motion.hover * 9 + motion.select * 5);
  });

  return (
    <group position={[-1.2 * U, 5.5 * PLATE, 6 * U]}>
      <group ref={blades}>
        <Build pieces={FAN} />
      </group>
    </group>
  );
}

const FAN = moc((m) => {
  for (let index = 0; index < 5; index++) {
    const angle = (index / 5) * Math.PI * 2;
    for (const [radius, twist] of [[0.55, 0.2], [0.95, 0.5]] as const) {
      m.disc(Math.cos(angle + twist) * radius, Math.sin(angle + twist) * radius * 2.5, 0, radius * 0.75, 0.12, C.lightGray);
    }
  }
  m.disc(0, 0, 0.1, 0.8, 0.3, C.pearl, { finish: 'metal' });
});

const STATUS = [C.transGreen, C.transGreen, C.transYellow];

function StatusLights() {
  const motion = useModuleMotion();
  const materials = useMemo(() => STATUS.map((color) => createMaterial(color, 'glow')), []);
  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials]);
  useMotionFrame((time) => {
    // Tick-rate indicator: the lit bar walks down the panel.
    const lit = Math.floor(time * 2.5) % materials.length;
    materials.forEach((material, index) => {
      material.emissiveIntensity = (index === lit ? 2 : 0.35) * (1 - 0.7 * motion.dim);
    });
  });

  return (
    <group position={[2.2 * U, 7.2 * PLATE, 6 * U]}>
      {materials.map((material, index) => (
        <mesh key={index} material={material} position-y={index * 0.064} userData={{ noDim: true }}>
          <boxGeometry args={[0.34, 0.032, 0.02]} />
        </mesh>
      ))}
    </group>
  );
}

/** The posts that keep the logic (base) and the visual layer (arena) visibly separate. */
function LayerPins() {
  const group = useRef<Group>(null);
  const motion = useModuleMotion();

  useMotionFrame(() => {
    if (!group.current) return;
    const travel = motion.layer * LAYER_TRAVEL + motion.explode * (ARENA_LIFT - DECK_LIFT);
    group.current.visible = travel > 0.02;
    for (const pin of group.current.children) {
      pin.scale.y = Math.max(travel, 0.001);
      pin.position.y = travel / 2;
    }
  });

  return (
    <group ref={group} position-y={BASE_TOP - PLATE} visible={false}>
      {[[-2.5, -4.5], [2.5, -4.5], [-2.5, 3.5], [2.5, 3.5]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x * U, 0, z * U]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 1, 10]} />
          <meshPhysicalMaterial color="#aab3c0" {...METAL_FINISH} />
        </mesh>
      ))}
    </group>
  );
}

export function SmpCombatModule(_: ModuleProps) {
  const motion = useModuleMotion();
  const arena = useRef<Group>(null);

  useMotionFrame(() => {
    // The arena clears the lifted server deck by a full band in the exploded view.
    if (arena.current) arena.current.position.y = BASE_TOP + motion.layer * LAYER_TRAVEL + motion.explode * ARENA_LIFT;
  });

  return (
    <group>
      <Build pieces={SERVER} position-y={BASE_BOTTOM} />
      <Snap step={8} lift={explodeLift(SERVER, FRONT_ANCHOR)}>
        <group position-y={BASE_BOTTOM}>
          <ServerFan />
          <StatusLights />
        </group>
      </Snap>
      <Lift by={DECK_LIFT}><LayerPins /></Lift>
      <group ref={arena} position-y={BASE_TOP}>
        <Build pieces={ARENA} />
        <Snap step={12} lift={explodeLift(ARENA, 14)}>
          <Fighter index={0} position={[-0.05, 2 * PLATE, -0.42]} />
          <Fighter index={1} position={[0.05, 2 * PLATE, 0.3]} />
          {CRYSTALS.map((crystal) => <Crystal key={crystal.color} {...crystal} />)}
        </Snap>
      </group>
    </group>
  );
}
