import { useEffect, useMemo, useRef } from 'react';
import type { Group, Mesh } from 'three';
import { Build, createMaterial, Lift, Snap } from '../kit/Build';
import { explodeLifts, volumesOf } from '../kit/explode';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import { spring, stepSpring, useMotionFrame } from '../motion/motion';
import { useModuleMotion } from './ModuleShell';
import type { ModuleProps } from './moduleLayout';
import { METAL_FINISH } from './moduleParts';

const S = { studs: false };
const PANEL = '#262d3a';
const OBSIDIAN = '#2b2140';

/** Heights in plates: chassis 0-10, lid 10-12, arena ground 12-16, castle above. */
const LID_Y = 10;
const ARENA_Y = 12;
/** Walkable surface of the arena, relative to its underside. */
const GROUND = 4;
/** How far the visual layer floats off the server logic while the module is inspected. */
const LAYER_TRAVEL = 0.5;
const FAN = { x: -2, y: 5.5 };

/** Server chassis (10 x 12 studs): the authoritative logic half of the module. */
const CHASSIS = moc((m) => {
  m.step(0).box(-5, 0, -6, 10, 1, 12, C.black, S);
  m.step(1).box(-4, 1, -5, 8, 9, 10, C.black, S);
  for (let course = 0; course < 3; course++) {
    const y = 1 + course * 3;
    m.step(1 + course);
    for (const x of [-5, 4]) for (const z of [-6, 5]) m.box(x, y, z, 1, 3, 1, C.gunmetal, S);
    m.box(-4, y, -6, 4, 3, 1, PANEL, S).box(0, y, -6, 4, 3, 1, PANEL, S);
    for (const x of [-5, 4]) {
      if (course !== 1) {
        m.box(x, y, -5, 1, 3, 4, PANEL, S).box(x, y, -1, 1, 3, 2, PANEL, S).box(x, y, 1, 1, 3, 4, PANEL, S);
        continue;
      }
      // Ventilated middle course.
      m.box(x, y, -5, 1, 3, 1, PANEL, S).box(x, y, 4, 1, 3, 1, PANEL, S);
      for (let slat = 0; slat < 8; slat++) m.box(x < 0 ? -4.7 : 4, y, -3.8 + slat, 0.7, 3, 0.6, C.pearl, { ...S, finish: 'metal' });
    }
  }
  // Front: fan bay on the left, patch panel on the right.
  m.step(4).box(-4, 1, 5, 4, 9, 0.5, C.gunmetal, S).box(0, 1, 5, 4, 9, 0.7, PANEL, S);
  m.step(5).disc(FAN.x, FAN.y, 5.55, 3.4, 0.1, C.black).ring(FAN.x, FAN.y, 5.68, 3.2, C.pearl, { finish: 'metal' });
  for (const x of [-3.7, -0.3]) for (const y of [1.8, 9.2]) m.disc(x, y, 5.55, 0.34, 0.12, C.lightGray, { finish: 'chrome' });
  m.step(6);
  [C.yellow, C.blue, C.red].forEach((color, index) => {
    const x = 0.55 + index * 1.05;
    m.box(x, 2.6, 5.7, 0.8, 1.6, 0.1, C.black, S).box(x + 0.15, 2.8, 5.8, 0.5, 1.1, 0.3, C.lightGray, S);
    // Patch lead: out of the port and down into the foot plate.
    m.bar([x + 0.4, 3.3, 6.05], [x + 0.4, 1.6, 6.3], color, { radius: 0.022 }).bar([x + 0.4, 1.6, 6.3], [x + 0.4, 0.5, 6], color, { radius: 0.022 });
  });
});

/** Lid with the four guide sockets the arena slides on. */
const LID = moc((m) => {
  m.step(4).box(-5, LID_Y, -6, 10, 1, 12, C.gunmetal, S);
  m.step(5);
  for (const [x, width] of [[-5, 4], [-1, 2], [1, 4]]) {
    m.tile(x, LID_Y + 1, 5, width, 1, C.green).tile(x, LID_Y + 1, -6, width, 1, C.green);
  }
  for (const x of [-5, 4]) for (const z of [-5, 0]) m.tile(x, LID_Y + 1, z, 1, 5, C.green);
  m.box(-4, LID_Y + 1, -5, 8, 0.5, 10, C.darkGray, S);
});
const PIN_SPOTS = [[-3, -4], [3, -4], [-3, 4], [3, 4]] as const;

/**
 * Top-down arena, 10 x 12 studs (first row is the back). g grass, s stone ring, d dirt path,
 * w water, l lava, b plank bridge.
 */
const MAP = [
  'gggggggggg',
  'ggggddgggg',
  'ggggddgggg',
  'ggssssssgg',
  'ggssssssgg',
  'ggssssssll',
  'ggssssssll',
  'ggssssssgg',
  'ggssssssgg',
  'wwggddgggg',
  'wwwwbbwwww',
  'gggwbbwwgg',
];

/** Voxel terrain with its props (y = 0 is the underside). */
const TERRAIN = moc((m) => {
  m.step(6).box(-5, 0, -6, 10, 1, 12, C.brown, S);
  MAP.forEach((row, line) => {
    const z = line - 6;
    // Merge equal neighbours into 1xN plates, at most four studs long.
    for (let start = 0; start < row.length;) {
      const kind = row[start];
      let end = start + 1;
      while (end < row.length && row[end] === kind && end - start < 4) end++;
      const x = start - 5;
      const width = end - start;
      start = end;
      if (kind === 'w' || kind === 'l') {
        m.step(6).tile(x, 1, z, width, 1, kind === 'w' ? C.darkBlue : C.red);
        m.step(7).tile(x, 2, z, width, 1, kind === 'w' ? C.transBlue : C.orange, { finish: 'trans' });
        continue;
      }
      m.step(6).box(x, 1, z, width, 2, 1, C.brown, S);
      m.step(7);
      if (kind === 'g') m.box(x, 3, z, width, 1, 1, (line + x) % 3 ? C.green : C.lime);
      else if (kind === 'b') m.tile(x, 3, z, width, 1, C.nougat);
      else if (kind === 'd') m.tile(x, 3, z, width, 1, C.darkTan);
      else m.tile(x, 3, z, width, 1, line % 2 ? C.lightGray : C.gray);
    }
  });
  // Oak.
  m.step(8).box(-4, GROUND, -2, 1, 6, 1, C.brown, S);
  m.step(9).box(-5, GROUND + 6, -3, 3, 3, 3, C.darkGreen);
  m.step(10).box(-4, GROUND + 9, -2, 1, 2, 1, C.green);
  // Loot chest.
  m.step(8).box(3, GROUND, 1, 2, 2, 1, C.nougat, S).tile(3, GROUND + 2, 1, 2, 1, C.brown);
  m.box(3.8, GROUND + 1.2, 2, 0.4, 1.2, 0.1, C.gold, { ...S, finish: 'metal' });
  // Lantern posts on the shore.
  for (const x of [-5, 4]) {
    m.step(8).box(x, GROUND, 5, 1, 3, 1, C.darkGray);
    m.step(9).round(x, GROUND + 3, 5, 1, 2, C.transYellow, { finish: 'trans' });
  }
});

const TOWER_TOP = GROUND + 10;
/** Two round-roofed towers joined by a portal of obsidian. */
const CASTLE = moc((m) => {
  for (const x of [-5, 3]) {
    for (let course = 0; course < 3; course++) {
      m.step(8 + course).box(x, GROUND + course * 3, -6, 2, 3, 2, course === 1 ? C.gray : C.lightGray, S);
    }
    m.box(x + 0.75, GROUND + 4, -4, 0.5, 2.4, 0.06, C.black, S);
    m.step(11).box(x, GROUND + 9, -6, 2, 1, 2, C.darkGray);
    m.step(12).cone(x, TOWER_TOP, -6, 2, 5, C.green, S);
  }
  for (const x of [-3, 2]) {
    m.step(8).box(x, GROUND, -6, 1, 3, 1, C.gray, S).box(x, GROUND + 3, -6, 1, 3, 1, C.lightGray, S);
    m.step(9).box(x, GROUND + 6, -6, 1, 1, 1, C.gray);
  }
  for (let block = 0; block < 4; block++) {
    m.step(8 + (block >> 1));
    for (const x of [-2, 1]) m.box(x, GROUND + block * 3, -6, 1, 3, 1, OBSIDIAN, S);
  }
  m.step(8).box(-1, GROUND, -6, 2, 1, 1, OBSIDIAN, S);
  m.step(10).box(-1, GROUND + 9, -6, 2, 3, 1, OBSIDIAN, S);
  m.step(11).tile(-2, GROUND + 12, -6, 4, 1, C.gunmetal);
});

const FIGHTER = (shirt: string) => moc((m) => {
  for (const x of [-0.6, 0.02]) m.box(x, 0, -0.3, 0.58, 2.4, 0.6, C.darkBlue, S);
  m.box(-0.6, 2.4, -0.35, 1.2, 2.8, 0.7, shirt, S);
  m.box(-0.5, 5.2, -0.5, 1, 1.8, 1, C.nougat, S).box(-0.5, 7, -0.5, 1, 0.8, 1, C.brown);
  for (const x of [-0.29, 0.13]) m.box(x, 5.9, 0.5, 0.16, 0.45, 0.05, C.black, S);
});
const FIGHTERS = [FIGHTER(C.azure), FIGHTER(C.red)];

/** Hinged at the shoulder. */
const SWORD_ARM = (shirt: string) => moc((m) => {
  m.box(-0.2, -2.4, -0.22, 0.4, 2.6, 0.44, shirt, S).box(-0.16, -3, -0.2, 0.32, 0.6, 0.4, C.nougat, S);
  m.box(-0.4, -2.95, 0.2, 0.8, 0.5, 0.2, C.gold, { ...S, finish: 'metal' });
  m.box(-0.14, -2.9, 0.4, 0.28, 0.4, 1.9, C.white, S);
});
const ARMS = [SWORD_ARM(C.azure), SWORD_ARM(C.red)];

const SHIELD = moc((m) => {
  m.box(-0.2, -2.4, -0.22, 0.4, 2.6, 0.44, C.azure, S);
  m.box(-0.65, -3.4, 0.25, 1.1, 2.8, 0.25, C.gray, S).disc(-0.1, -2, 0.55, 0.5, 0.2, C.gold, { finish: 'metal' });
});

const FIGHTER_SCALE = 1.3;

function Fighter({ index }: { index: 0 | 1 }) {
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
    stepSpring(lunge, !reduced && beat >= 0.18 && beat < 0.4 ? 0.07 : 0, delta, 200, 16);
    swing.current.rotation.x = arm.value;
    body.current.position.z = lunge.value;
  });

  // They face each other across the stone ring, in profile to the camera.
  const side = index ? 1 : -1;
  return (
    <group position={[side * 2 * U, GROUND * PLATE, 0]} rotation-y={(-side * Math.PI) / 2 + 0.2} scale={FIGHTER_SCALE}>
      <group ref={body}>
        <Build pieces={FIGHTERS[index]} rigid />
        <group ref={swing} position={[0.82 * U, 4.9 * PLATE, 0]}>
          <Build pieces={ARMS[index]} rigid />
        </group>
        <group position={[-0.82 * U, 4.9 * PLATE, 0]} rotation-x={-0.3}>
          <Build pieces={index ? ARMS[1] : SHIELD} rigid />
        </group>
      </group>
    </group>
  );
}

const CRYSTALS = [{ color: C.transBlue, x: -4 }, { color: C.transPurple, x: 4 }];

/** Gem on a tower roof: it rises off its finial and turns only while the module is inspected. */
function Crystal({ color, x }: (typeof CRYSTALS)[number]) {
  const motion = useModuleMotion();
  const gem = useRef<Mesh>(null);
  const rise = useRef(spring()).current;
  const material = useMemo(() => createMaterial(color, 'trans'), [color]);
  const seat = (TOWER_TOP + 6.6) * PLATE;

  useEffect(() => () => material.dispose(), [material]);
  useMotionFrame((_, delta, reduced) => {
    if (!gem.current) return;
    const active = reduced ? 0 : Math.max(motion.hover, motion.select);
    stepSpring(rise, active > 0.5 ? 1 : 0, delta, 120, 10);
    gem.current.position.y = seat + rise.value * 0.1;
    gem.current.rotation.y += delta * active * 2.2;
    material.emissiveIntensity = (0.3 + rise.value * 1.2) * (1 - 0.7 * motion.dim);
  });

  return (
    <mesh ref={gem} material={material} position={[x * U, seat, -5 * U]} scale={[0.8, 1.15, 0.8]}>
      <octahedronGeometry args={[0.12, 0]} />
    </mesh>
  );
}

/** Rippling membrane inside the obsidian frame. */
function PortalMembrane() {
  const motion = useModuleMotion();
  const material = useMemo(() => {
    const created = createMaterial(C.transPurple, 'trans');
    created.opacity = 0.78;
    return created;
  }, []);

  useEffect(() => () => material.dispose(), [material]);
  useMotionFrame((time, _, reduced) => {
    const pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(time * 2.2);
    material.emissiveIntensity = (0.55 + pulse * 0.35 + Math.max(motion.hover, motion.select) * 0.6) * (1 - 0.7 * motion.dim);
  });

  return (
    <mesh material={material} position={[0, (GROUND + 5) * PLATE, -5.5 * U]}>
      <boxGeometry args={[2 * U, 8 * PLATE, 0.3 * U]} />
    </mesh>
  );
}

const FAN_BLADES = moc((m) => {
  for (let index = 0; index < 5; index++) {
    const angle = (index / 5) * Math.PI * 2;
    for (const [radius, twist] of [[0.6, 0.2], [1.05, 0.5]] as const) {
      m.disc(Math.cos(angle + twist) * radius, Math.sin(angle + twist) * radius * 2.5, 0, radius * 0.75, 0.1, C.lightGray);
    }
  }
  m.disc(0, 0, 0.08, 0.9, 0.22, C.pearl, { finish: 'metal' });
});

function ServerFan() {
  const blades = useRef<Group>(null);
  const motion = useModuleMotion();
  useMotionFrame((_, delta, reduced) => {
    // Spins up under load (hover / focus).
    if (blades.current && !reduced) blades.current.rotation.z -= delta * (1.2 + motion.hover * 9 + motion.select * 5);
  });

  return (
    <group ref={blades} position={[FAN.x * U, FAN.y * PLATE, 5.68 * U]}>
      <Build pieces={FAN_BLADES} rigid />
    </group>
  );
}

const STATUS = [C.transGreen, C.transGreen, C.transYellow];

function StatusLights() {
  const motion = useModuleMotion();
  const materials = useMemo(() => STATUS.map((color) => createMaterial(color, 'glow')), []);
  useEffect(() => () => materials.forEach((material) => material.dispose()), [materials]);
  useMotionFrame((time) => {
    // Tick-rate indicator: the lit bar walks down the panel.
    const lit = Math.floor(time * 2.5) % materials.length;
    for (let index = 0; index < materials.length; index++) {
      materials[index].emissiveIntensity = (index === lit ? 2 : 0.35) * (1 - 0.7 * motion.dim);
    }
  });

  return (
    <group position={[2 * U, 5.8 * PLATE, 5.75 * U]}>
      {materials.map((material, index) => (
        <mesh key={index} material={material} position-y={index * 0.09} userData={{ noDim: true }}>
          <boxGeometry args={[0.5, 0.045, 0.03]} />
        </mesh>
      ))}
    </group>
  );
}

const LIFTS = explodeLifts([
  volumesOf(CHASSIS),
  volumesOf(LID),
  // Terrain plus both fighters with their swords raised.
  [...volumesOf(TERRAIN, [0, ARENA_Y, 0]), [-4, ARENA_Y + GROUND, -2, 4, ARENA_Y + GROUND + 14, 2]],
  volumesOf(CASTLE, [0, ARENA_Y, 0]),
]);

/** Steel posts that keep the logic (server) and the visual layer (arena) visibly separate. */
function LayerPins() {
  const group = useRef<Group>(null);
  const motion = useModuleMotion();

  useMotionFrame(() => {
    if (!group.current) return;
    const travel = motion.layer * LAYER_TRAVEL + motion.explode * (LIFTS[2] - LIFTS[1]);
    group.current.visible = travel > 0.02;
    for (const pin of group.current.children) {
      pin.scale.y = Math.max(travel, 0.001);
      pin.position.y = travel / 2;
    }
  });

  return (
    <group ref={group} position-y={ARENA_Y * PLATE} visible={false}>
      {PIN_SPOTS.map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x * U, 0, z * U]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 1, 12]} />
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
    if (arena.current) arena.current.position.y = ARENA_Y * PLATE + motion.layer * LAYER_TRAVEL;
  });

  return (
    <group>
      <Lift by={LIFTS[0]}>
        <Build pieces={CHASSIS} rigid />
        <Snap step={7}>
          <ServerFan />
          <StatusLights />
        </Snap>
      </Lift>
      <Lift by={LIFTS[1]}>
        <Build pieces={LID} rigid />
        <LayerPins />
      </Lift>
      <group ref={arena} position-y={ARENA_Y * PLATE}>
        <Lift by={LIFTS[2]}>
          <Build pieces={TERRAIN} rigid />
          <Snap step={11}>
            <Fighter index={0} />
            <Fighter index={1} />
          </Snap>
        </Lift>
        <Lift by={LIFTS[3]}>
          <Build pieces={CASTLE} rigid />
          <Snap step={13}>
            <PortalMembrane />
            {CRYSTALS.map((crystal) => <Crystal key={crystal.color} {...crystal} />)}
          </Snap>
        </Lift>
      </group>
    </group>
  );
}
