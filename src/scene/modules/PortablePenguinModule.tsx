import { useEffect, useMemo, useRef } from 'react';
import { MathUtils } from 'three';
import type { Group } from 'three';
import { Build, createMaterial, Lift, Snap } from '../kit/Build';
import { explodeLifts, volumesOf } from '../kit/explode';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import { spring, stepSpring, useMotionFrame } from '../motion/motion';
import { useModuleMotion } from './ModuleShell';
import type { ModuleProps } from './moduleLayout';

/** Smooth-sided brick. */
const S = { studs: false };
const BEAK = '#FF9F1C';

/** Heights (plates): base 0-3, chassis 3-12, deck 12-14, penguin above. */
const CHASSIS_Y = 3;
const DECK_Y = 12;
const DECK_TOP = 14;
const PENGUIN_Z = 2;
const PENGUIN_SCALE = 2.7;
/** Penguin proportions in its own grid: torso and head share one 1 x 1 stud section. */
const FEET_H = 0.4;
const TORSO_H = 2.8;
const HEAD_H = 2.1;
const WING_ANGLE = 0.12;
const VAULT = { x: 2, y: 7.5 };
const LED_COLORS = [C.transGreen, C.transBlue, C.transYellow];

function buildDrive(accent: string) {
  /** Foot of the stick: the USB-A plug slides out of an open socket at the front. */
  const base = moc((m) => {
    m.step(0).box(-5, 0, -5, 10, 1, 10, C.black, S);
    m.step(1).box(-5, 1, -5, 10, 2, 8, C.gunmetal, S);
    for (const x of [-5, 2]) m.box(x, 1, 3, 3, 2, 2, C.gunmetal, S);
  });

  /** Three running-bond courses around a server bay (left) and the LUKS vault (right). */
  const chassis = moc((m) => {
    m.step(2).box(-4, CHASSIS_Y, -4, 8, 9, 7, C.black, S);
    for (let course = 0; course < 3; course++) {
      const y = CHASSIS_Y + course * 3;
      const odd = course % 2 === 1;
      m.step(2 + course);
      for (const [x, width] of odd ? [[-5, 2], [-3, 4], [1, 4]] : [[-5, 4], [-1, 4], [3, 2]]) m.box(x, y, -5, width, 3, 1, accent, S);
      for (const x of [-5, 4]) {
        if (odd) {
          // Cooling louvres in the middle course.
          m.box(x, y, -4, 1, 3, 1, accent, S).box(x, y, 2, 1, 3, 1, accent, S);
          m.box(x < 0 ? -4.5 : 4, y, -3, 0.5, 3, 5, C.black, S);
          for (let slat = 0; slat < 5; slat++) m.box(x < 0 ? -5 : 4.5, y, -2.8 + slat, 0.5, 3, 0.6, C.pearl, { ...S, finish: 'metal' });
        } else m.box(x, y, -4, 1, 3, 4, accent, S).box(x, y, 0, 1, 3, 3, accent, S);
      }
      for (const x of [-5, -1, 4]) m.box(x, y, 3, 1, 3, 2, x === -1 ? C.darkBlue : accent, S);
      // Hot-swap drive sled: slots, handle and a lit activity LED.
      m.step(5 + course).box(-4, y, 3, 3, 3, 1.4, C.darkGray, S);
      m.box(-3.9, y + 0.3, 4.4, 2.8, 2.4, 0.15, C.gunmetal, S);
      for (let slot = 0; slot < 4; slot++) m.box(-3.7 + slot * 0.38, y + 0.7, 4.55, 0.18, 1.6, 0.1, C.black, S);
      m.bar([-1.75, y + 0.6, 4.64], [-1.75, y + 1.9, 4.64], C.lightGray, { finish: 'chrome', radius: 0.014 });
    }
    // Vault: a round door on a steel frame.
    m.step(6).box(0, CHASSIS_Y, 3, 4, 9, 1.4, C.gunmetal, S);
    m.step(7).disc(VAULT.x, VAULT.y, 4.5, 3.5, 0.2, C.pearl, { finish: 'metal' });
    m.step(8).disc(VAULT.x, VAULT.y, 4.68, 2.5, 0.16, C.darkBlue);
    for (let index = 0; index < 8; index++) {
      const angle = (index / 8) * Math.PI * 2 + Math.PI / 8;
      m.disc(VAULT.x + Math.cos(angle) * 1.48, VAULT.y + Math.sin(angle) * 3.7, 4.65, 0.32, 0.12, C.lightGray, { finish: 'chrome' });
    }
  });

  /** Lid: tiled rim, ice field for the mascot, RAM-overlay board and carry handle at the back. */
  const deck = moc((m) => {
    m.step(8).box(-5, DECK_Y, -5, 10, 1, 10, C.white, S);
    m.step(9);
    for (const [x, width] of [[-5, 4], [-1, 2], [1, 4]]) m.tile(x, DECK_Y + 1, 4, width, 1, C.white);
    for (const x of [-5, 4]) m.tile(x, DECK_Y + 1, -4, 1, 4, C.white).tile(x, DECK_Y + 1, 0, 1, 4, C.white);
    // Blue field: studs all around a smooth landing where the mascot stands.
    for (const x of [-4, 2]) m.box(x, DECK_Y + 1, 0, 2, 1, 4, accent);
    m.box(-2, DECK_Y + 1, 0, 4, 1, 1, accent).box(-2, DECK_Y + 1, 1, 4, 1, 3, accent, S).box(-4, DECK_Y + 1, -4, 8, 1, 4, C.darkGreen, S);
    m.box(-5, DECK_Y + 1, -5, 10, 1, 1, C.gunmetal);
    for (const z of [-3, -1.5]) {
      m.step(10).box(-3.5, DECK_TOP, z, 7, 1, 1, C.black, S);
      m.step(11).box(-3, DECK_TOP + 1, z + 0.25, 6, 4, 0.5, C.green, S).box(-3, DECK_TOP + 1, z + 0.75, 6, 0.6, 0.06, C.gold, { ...S, finish: 'metal' });
      for (let chip = 0; chip < 4; chip++) m.box(-2.7 + chip * 1.45, DECK_TOP + 2.1, z + 0.75, 1.05, 2.2, 0.12, C.black, S);
    }
    m.step(10);
    for (const x of [-4, 3]) m.box(x, DECK_TOP, -5, 1, 3, 1, C.gunmetal, S).box(x, DECK_TOP + 3, -5, 1, 3, 1, C.gunmetal, S);
    m.step(11).box(-3, DECK_TOP + 5, -5, 6, 1, 1, C.black, S).tile(-4, DECK_TOP + 6, -5, 8, 1, accent);
  });
  return { base, chassis, deck };
}

const PLUG = moc((m) => {
  const steel = { studs: false, finish: 'metal' } as const;
  m.box(-1.2, 0.05, 0, 2.4, 0.3, 4, C.white, steel).box(-1.2, 1.65, 0, 2.4, 0.3, 4, C.white, steel);
  for (const x of [-1.2, 1]) m.box(x, 0.35, 0, 0.2, 1.3, 4, C.white, steel);
  m.box(-1, 0.35, 0, 2, 0.6, 3.7, C.black, S);
  for (const x of [-0.78, -0.33, 0.12, 0.57]) m.box(x, 0.95, 2, 0.22, 0.12, 1.6, C.gold, { studs: false, finish: 'metal' });
});

const WHEEL = moc((m) => {
  m.ring(0, 0, 0, 1.7, C.lightGray, { finish: 'chrome', radius: 0.02 });
  for (let index = 0; index < 4; index++) {
    const angle = (index * Math.PI) / 4;
    const x = Math.cos(angle) * 1.05;
    const y = Math.sin(angle) * 1.05 * 2.5;
    m.bar([-x, -y, 0], [x, y, 0], C.lightGray, { finish: 'chrome', radius: 0.013 });
    m.disc(x, y, 0, 0.34, 0.3, C.yellow).disc(-x, -y, 0, 0.34, 0.3, C.yellow);
  }
  m.disc(0, 0, 0.05, 0.7, 0.35, C.gold, { finish: 'metal' });
});

/**
 * Compact brick-built penguin. Details are sunk into the black bricks, so they sit proud of the
 * surface without a gap behind them.
 */
const PENGUIN_BODY = moc((m) => {
  for (const x of [-0.46, 0.04]) m.box(x, 0, -0.3, 0.42, FEET_H, 1.06, BEAK, S);
  m.box(-0.5, FEET_H, -0.5, 1, TORSO_H, 1, C.black, S);
  // White belly with the same black margin on all four sides (0.13 stud = 0.325 plate).
  m.tile(-0.37, FEET_H + 0.325, 0.42, 0.74, 0.14, C.white, {}, TORSO_H - 0.65);
});

/** Same section as the torso, one centred stud, square eyes and a short beak right below them. */
const PENGUIN_HEAD = moc((m) => {
  m.box(-0.5, 0, -0.5, 1, HEAD_H, 1, C.black);
  for (const x of [-0.36, 0.10]) {
    m.box(x, 0.85, 0.42, 0.26, 0.62, 0.12, C.white, S)
      .box(x + 0.05, 0.95, 0.42, 0.16, 0.4, 0.145, C.black, S);
  }
  m.box(-0.2, 0.42, 0.42, 0.4, 0.56, 0.36, BEAK, S);
});


/** Short, broad slope hinged at the shoulder; its flat side lies against the torso. */
const WINGS = ([-1, 1] as const).map((side) => ({
  side,
  pieces: moc((m) => {
    m.slope(side < 0 ? -0.2 : 0, -2.1, -0.37, 0.2, 2.1, 0.74, C.black, side < 0 ? 'left' : 'right');
  }),
}));

function RackLed({ color, index }: { color: string; index: number }) {
  const motion = useModuleMotion();
  const material = useMemo(() => {
    const created = createMaterial(color, 'glow');
    created.userData.noDim = true;
    return created;
  }, [color]);

  useEffect(() => () => material.dispose(), [material]);
  useMotionFrame((time, _, reduced) => {
    // Disk-activity flicker: short uneven bursts, different on every unit.
    const burst = reduced ? 1 : Number(Math.sin(time * (7 + index * 2.3)) + Math.sin(time * 3.1 + index * 2) > 0.3);
    material.emissiveIntensity = (0.25 + burst * 1.6) * (1 - 0.8 * motion.dim);
  });

  return (
    <mesh material={material} position={[-1.4 * U, (CHASSIS_Y + index * 3 + 1.5) * PLATE, 4.58 * U]}>
      <boxGeometry args={[0.045, 0.09, 0.022]} />
    </mesh>
  );
}

function VaultWheel() {
  const wheel = useRef<Group>(null);
  const motion = useModuleMotion();
  const turn = useRef(spring()).current;

  useMotionFrame((time, delta, reduced) => {
    if (!wheel.current || reduced) return;
    // Combination dial: a quarter turn that overshoots and locks; hovering spins it on.
    const goal = (Math.floor(time / 4.2) + Math.round(motion.hover) + Math.round(motion.select) * 2) * (Math.PI / 2);
    stepSpring(turn, goal, delta, 90, 11);
    wheel.current.rotation.z = -turn.value;
  });

  return (
    <group ref={wheel} position={[VAULT.x * U, VAULT.y * PLATE, 4.92 * U]}>
      <Build pieces={WHEEL} rigid />
    </group>
  );
}

function UsbPlug() {
  const plug = useRef<Group>(null);
  const motion = useModuleMotion();
  const slide = useRef(spring()).current;

  useMotionFrame((_, delta) => {
    if (!plug.current) return;
    // Slides out ready to be plugged in while the module is inspected; its root never leaves the socket.
    stepSpring(slide, Math.max(motion.hover * 0.4, motion.select), delta, 190, 14);
    plug.current.position.z = 3.1 * U + slide.value * 0.18;
  });

  return (
    <group ref={plug} position={[0, PLATE, 3.1 * U]}>
      <Build pieces={PLUG} rigid />
    </group>
  );
}

function Penguin() {
  const motion = useModuleMotion();
  const head = useRef<Group>(null);
  const wings = useRef<(Group | null)[]>([]);
  const hop = useRef<Group>(null);
  const jump = useRef(spring()).current;
  const state = useRef({ hovered: false, look: 0 }).current;

  useMotionFrame((time, delta, reduced) => {
    if (!head.current || !hop.current || reduced) return;
    const hovered = motion.hover > 0.5;
    if (hovered && !state.hovered) jump.velocity += 0.9;
    state.hovered = hovered;
    stepSpring(jump, 0, delta, 240, 12);
    // The whole mascot hops: feet, body, wings and head leave the deck together.
    hop.current.position.y = Math.max(0, jump.value);
    // Looks around in short glances, then stays still.
    const beat = Math.floor(time / 2.3) % 5;
    state.look = MathUtils.damp(state.look, [0, 0.3, 0, -0.34, 0][beat] * (hovered ? 0 : 1), 9, delta);
    head.current.rotation.y = state.look;
    for (let index = 0; index < wings.current.length; index++) {
      const wing = wings.current[index];
      if (wing) wing.rotation.z = (index ? 1 : -1) * (WING_ANGLE + Math.min(0.7, Math.abs(jump.velocity) * 0.8));
    }
  });

  return (
    <group position={[0, DECK_TOP * PLATE, PENGUIN_Z * U]} rotation-y={0.18} scale={PENGUIN_SCALE}>
      <group ref={hop}>
        <Build pieces={PENGUIN_BODY} rigid />
        {WINGS.map(({ side, pieces }, index) => (
          <group
            key={side}
            ref={(node) => { wings.current[index] = node; }}
            position={[side * 0.49 * U, (FEET_H + TORSO_H - 0.2) * PLATE, 0]}

            rotation-z={side * WING_ANGLE}
          >
            <Build pieces={pieces} rigid />
          </group>
        ))}
        <group ref={head} position-y={(FEET_H + TORSO_H) * PLATE}>
          <Build pieces={PENGUIN_HEAD} rigid />
        </group>
      </group>
    </group>
  );
}

export function PortablePenguinModule({ project }: ModuleProps) {
  const { base, chassis, deck, lifts } = useMemo(() => {
    const drive = buildDrive(project.color);
    return {
      ...drive,
      lifts: explodeLifts([
        volumesOf(drive.base),
        volumesOf(drive.chassis),
        volumesOf(drive.deck),
        // Penguin, wings open.
        [[-2.4, DECK_TOP, PENGUIN_Z - 1.5, 2.4, DECK_TOP + (FEET_H + TORSO_H + HEAD_H + 0.6) * PENGUIN_SCALE, PENGUIN_Z + 2]],
      ]),
    };
  }, [project.color]);

  return (
    <group>
      <Lift by={lifts[0]}>
        <Build pieces={base} rigid />
        <Snap step={9}><UsbPlug /></Snap>
      </Lift>
      <Lift by={lifts[1]}>
        <Build pieces={chassis} rigid />
        <Snap step={9}>
          {LED_COLORS.map((color, index) => <RackLed key={color} color={color} index={index} />)}
          <VaultWheel />
        </Snap>
      </Lift>
      <Lift by={lifts[2]}><Build pieces={deck} rigid /></Lift>
      <Lift by={lifts[3]}>
        <Snap step={13} drop={1.2}><Penguin /></Snap>
      </Lift>
    </group>
  );
}
