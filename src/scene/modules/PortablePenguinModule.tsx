import { useMemo, useRef } from 'react';
import { MathUtils } from 'three';
import type { Group, MeshPhysicalMaterial } from 'three';
import { Build, createMaterial, explodeLift, Snap } from '../kit/Build';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import { spring, stepSpring, useMotionFrame } from '../motion/motion';
import { useModuleMotion } from './ModuleShell';
import type { ModuleProps } from './moduleLayout';

const RACK_UNITS = [4, 7, 10];
const RACK_ANCHOR = 8;
const VAULT_ANCHOR = 9.5;
const USB_ANCHOR = 2.7;
const LED_COLORS = [C.transGreen, C.transBlue, C.transYellow];

/** A portable Linux drive: recessed shell, proud corner columns, rack, vault and USB plug. */
function buildShell(accent: string) {
  return moc((m) => {
    // Rubber-footed base plate with a tiled lip.
    m.step(0).box(-6, 0, -6, 12, 1, 12, C.gunmetal);
    m.step(1);
    for (const x of [-6, 4]) for (const z of [-6, 4]) m.box(x, 1, z, 2, 1, 2, C.black);
    m.box(-4, 1, -5, 8, 1, 10, C.darkBlue);
    m.tile(-4, 1, 5, 8, 1, C.gray).tile(-4, 1, -6, 8, 1, C.gray);

    // Body: three courses, inset half a stud behind the corner columns.
    for (const [index, y] of [2, 5, 8].entries()) {
      const course = m.step(2 + index);
      const color = index === 1 ? C.darkBlue : accent;
      for (const x of [-6, 4]) {
        for (const z of [-6, 4]) course.box(x, y, z, 2, 3, 2, C.gunmetal, { studs: false });
      }
      course.box(-4, y, -5.5, 4, 3, 4, color, { studs: false }).box(0, y, -5.5, 4, 3, 4, color, { studs: false });
      course.box(-5.5, y, -1.5, 11, 3, 3, color, { studs: false });
      course.box(-4, y, 1.5, 3, 3, 3.5, color, { studs: false }).box(-1, y, 1.5, 5, 3, 3.5, color, { studs: false });
    }

    // Side cooling grilles and ports.
    m.step(5);
    for (const x of [-6, 5.5]) {
      for (let slat = 0; slat < 6; slat++) m.box(x, 3, -3.6 + slat * 1.2, 0.5, 6, 0.55, C.black, { studs: false });
      m.tile(x, 9, -4, 0.5, 8, C.pearl, { finish: 'metal' });
    }

    // Equator trim, then the deck.
    m.step(6);
    m.tile(-6, 11, -6, 6, 2, C.white).tile(0, 11, -6, 6, 2, C.white);
    m.tile(-6, 11, 4, 4, 2, C.white).tile(-2, 11, 4, 4, 2, C.lightGray).tile(2, 11, 4, 4, 2, C.white);
    m.box(-6, 11, -4, 12, 1, 8, C.lightGray, { studs: false });
    m.step(7);
    m.box(-6, 12, -6, 12, 2, 2, accent, { studs: false });
    m.box(-6, 12, -4, 2, 2, 8, accent, { studs: false }).box(4, 12, -4, 2, 2, 8, accent, { studs: false });
    m.box(-4, 12, -4, 8, 2, 8, C.darkBlue, { studs: false });
    m.slope(-6, 12, 4, 3, 2, 2, accent, 'front').box(-3, 12, 4, 6, 2, 2, accent, { studs: false });
    m.slope(3, 12, 4, 3, 2, 2, accent, 'front');
    m.step(8);
    // Deck surface at 15 plates: smooth tiles with a studded mounting area.
    m.box(-6, 14, -6, 12, 1, 8, C.white);
    m.tile(-6, 14, 2, 3, 2, C.white).box(-3, 14, 2, 2, 1, 2, C.lightGray);
    m.tile(-1, 14, 2, 4, 2, C.darkBlue).grille(-6, 14, 4, 2, 1, C.darkGray).grille(-4, 14, 4, 2, 1, C.darkGray);
    m.box(3, 14, 2, 3, 1, 3, C.lightGray);
    m.round(-5.5, 15, 2.5, 1, 1, C.transBlue, { finish: 'trans' });
    // Blue 1x1 plate: the pin the penguin stands on.
    m.box(3.5, 15, 3.5, 1, 1, 1, C.blue);
  });
}

/** Front face details (rack, vault housing, USB collar). They sit 1 stud proud of the panel. */
const FRONT_DETAILS = moc((m) => {
  // Rack frame: one rigid sub-assembly riding with the shell course it is mounted on.
  m.hold(RACK_ANCHOR).step(6).box(-5, 3.6, 5, 4.4, 0.6, 1, C.black, { studs: false }).box(-5, 12.2, 5, 4.4, 0.6, 1, C.black, { studs: false });
  m.box(-5, 4.2, 5, 0.3, 8, 0.8, C.gunmetal, { studs: false }).box(-0.9, 4.2, 5, 0.3, 8, 0.8, C.gunmetal, { studs: false });
  RACK_UNITS.forEach((y, unit) => {
    const rack = m.hold(RACK_ANCHOR).step(7 + unit);
    rack.box(-4.7, y - 0.2, 5, 3.8, 2.2, 0.55, C.darkGray, { studs: false });
    for (let slot = 0; slot < 4; slot++) rack.box(-4.45 + slot * 0.42, y + 0.2, 5.5, 0.2, 1.4, 0.2, C.black, { studs: false });
    rack.box(-2.6, y + 0.6, 5.5, 0.8, 0.6, 0.25, C.pearl, { studs: false, finish: 'metal' });
  });
  // Vault: stacked round tiles facing forward, bolted rim and hinge (one rigid door).
  m.hold(VAULT_ANCHOR).step(7).box(-0.2, 5, 5, 4.6, 9, 0.35, C.gunmetal, { studs: false });
  m.step(8).disc(2.1, 9.5, 5.5, 4.2, 0.3, C.pearl, { finish: 'metal' }).ring(2.1, 9.5, 5.7, 3.7, C.black);
  m.step(9).disc(2.1, 9.5, 5.75, 3.2, 0.25, C.darkBlue, { finish: 'metal' });
  for (let index = 0; index < 8; index++) {
    const angle = (index / 8) * Math.PI * 2 + Math.PI / 8;
    m.disc(2.1 + Math.cos(angle) * 1.8, 9.5 + Math.sin(angle) * 4.5, 5.8, 0.35, 0.2, C.lightGray, { finish: 'chrome' });
  }
  m.box(-0.35, 7.5, 5.1, 0.55, 1.4, 0.7, C.pearl, { studs: false, finish: 'metal' });
  m.box(-0.35, 10.2, 5.1, 0.55, 1.4, 0.7, C.pearl, { studs: false, finish: 'metal' });
  // USB collar.
  m.hold(USB_ANCHOR).step(10).box(0.6, 1.2, 5, 3, 3, 0.9, C.black, { studs: false });
  m.tile(3, 4.2, 5, 0.6, 0.9, C.yellow);
});

const WHEEL = moc((m) => {
  m.ring(0, 0, 0, 2.1, C.lightGray, { finish: 'chrome', radius: 0.022 });
  for (let index = 0; index < 4; index++) {
    const angle = (index * Math.PI) / 4;
    const x = Math.cos(angle) * 1.45;
    const y = Math.sin(angle) * 3.6;
    m.bar([-x, -y, 0], [x, y, 0], C.lightGray, { finish: 'chrome' });
    m.disc(x, y, 0, 0.45, 0.4, C.yellow).disc(-x, -y, 0, 0.45, 0.4, C.yellow);
  }
  m.disc(0, 0, 0.2, 0.9, 0.5, C.pearl, { finish: 'metal' });
});

const PLUG = moc((m) => {
  m.box(-1.1, -0.9, 0, 2.2, 0.35, 2.4, C.lightGray, { studs: false, finish: 'chrome' });
  m.box(-1.1, 0.55, 0, 2.2, 0.35, 2.4, C.lightGray, { studs: false, finish: 'chrome' });
  m.box(-1.1, -0.55, 0, 0.2, 1.1, 2.4, C.lightGray, { studs: false, finish: 'chrome' });
  m.box(0.9, -0.55, 0, 0.2, 1.1, 2.4, C.lightGray, { studs: false, finish: 'chrome' });
  m.box(-0.8, -0.45, 0, 1.6, 0.5, 2.1, C.black, { studs: false });
  for (const x of [-0.62, -0.26, 0.1, 0.46]) m.box(x, 0.05, 0.7, 0.18, 0.12, 1.35, C.gold, { studs: false, finish: 'metal' });
});

/** Classic blocky LEGO penguin: black 1x1 head, tall black body with a white belly tile, orange feet. */
const PENGUIN_BODY = moc((m) => {
  // Two flat orange feet resting on the blue pin.
  for (const x of [-0.95, 0.05]) m.box(x, 0, -0.35, 0.9, 1, 1.4, C.orange, { studs: false });
  // Tall rectangular torso (two bricks high) with a smooth white belly tile on the front.
  m.box(-0.5, 1, -0.5, 1, 6, 1, C.black, { studs: false });
  m.tile(-0.36, 2, 0.5, 0.72, 0.1, C.white, {}, 4);
});

const PENGUIN_HEAD = moc((m) => {
  // 1x1 black brick with a single stud on top.
  m.box(-0.5, 0, -0.5, 1, 3, 1, C.black);
  // Square white eyes with black pupils.
  for (const x of [-0.4, 0.14]) {
    m.box(x, 1.5, 0.5, 0.26, 0.75, 0.06, C.white, { studs: false });
    m.box(x + 0.07, 1.65, 0.56, 0.12, 0.4, 0.05, C.black, { studs: false });
  }
  // Rectangular orange beak just below the eyes.
  m.box(-0.22, 0.65, 0.5, 0.44, 0.65, 0.34, C.orange, { studs: false });
});

const FLIPPER = moc((m) => {
  m.box(-0.12, -4, -0.4, 0.24, 4, 0.8, C.black, { studs: false });
});

function RackLed({ color, index }: { color: string; index: number }) {
  const motion = useModuleMotion();
  const material = useMemo(() => {
    const created = createMaterial(color, 'glow');
    created.userData.noDim = true;
    return created;
  }, [color]);
  const ref = useRef<MeshPhysicalMaterial>(material);

  useMotionFrame((time, _, reduced) => {
    // Disk-activity flicker: short uneven bursts, different on every unit.
    const burst = reduced ? 1 : Number(Math.sin(time * (7 + index * 2.3)) + Math.sin(time * 3.1 + index * 2) > 0.3);
    ref.current.emissiveIntensity = (0.25 + burst * 1.6) * (1 - 0.8 * motion.dim);
  });

  return (
    <mesh material={material} position={[-1.35 * U, (RACK_UNITS[index] + 1) * PLATE, 5.62 * U]}>
      <boxGeometry args={[0.07, 0.05, 0.04]} />
    </mesh>
  );
}

function Vault() {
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
    <group ref={wheel} position={[2.1 * U, 9.5 * PLATE, 6.05 * U]}>
      <Build pieces={WHEEL} />
    </group>
  );
}

function UsbPlug() {
  const plug = useRef<Group>(null);
  const motion = useModuleMotion();
  const slide = useRef(spring()).current;

  useMotionFrame((_, delta) => {
    if (!plug.current) return;
    // Slides out ready to be plugged in while the module is inspected.
    stepSpring(slide, Math.max(motion.hover * 0.4, motion.select), delta, 190, 14);
    plug.current.position.z = 5.6 * U + slide.value * 0.22;
  });

  return (
    <group ref={plug} position={[2.1 * U, 2.7 * PLATE, 5.6 * U]}>
      <Build pieces={PLUG} />
    </group>
  );
}

function Penguin() {
  const motion = useModuleMotion();
  const head = useRef<Group>(null);
  const flippers = useRef<(Group | null)[]>([]);
  const hop = useRef<Group>(null);
  const jump = useRef(spring()).current;
  const state = useRef({ hovered: false, look: 0 }).current;

  useMotionFrame((time, delta, reduced) => {
    if (!head.current || !hop.current || reduced) return;
    const hovered = motion.hover > 0.5;
    if (hovered && !state.hovered) jump.velocity += 0.9;
    state.hovered = hovered;
    stepSpring(jump, 0, delta, 240, 12);
    hop.current.position.y = Math.max(0, jump.value);
    // Looks around in short glances, then stays still.
    const beat = Math.floor(time / 2.3) % 5;
    state.look = MathUtils.damp(state.look, [0, 0.45, 0, -0.5, 0][beat] * (hovered ? 0 : 1), 9, delta);
    head.current.rotation.y = state.look;
    flippers.current.forEach((flipper, index) => {
      if (flipper) flipper.rotation.z = (index ? 1 : -1) * (0.22 + Math.abs(jump.velocity) * 0.9);
    });
  });

  return (
    <group position={[0.8, 16 * PLATE + 0.01, 0.8]} rotation-y={-0.35} scale={1.25}>
      <group ref={hop}>
        <Build pieces={PENGUIN_BODY} />
        {[-1, 1].map((side, index) => (
          <group key={side} ref={(node) => { flippers.current[index] = node; }} position={[side * 0.64 * U, 6.6 * PLATE, 0]}>
            <Build pieces={FLIPPER} />
          </group>
        ))}
        <group ref={head} position-y={7 * PLATE}>
          <Build pieces={PENGUIN_HEAD} />
        </group>
      </group>
    </group>
  );
}

export function PortablePenguinModule({ project }: ModuleProps) {
  const shell = useMemo(() => [...buildShell(project.color), ...FRONT_DETAILS], [project.color]);

  return (
    <group>
      <Build pieces={shell} />
      {LED_COLORS.map((color, index) => (
        <Snap key={color} step={10} lift={explodeLift(shell, RACK_ANCHOR)}>
          <RackLed color={color} index={index} />
        </Snap>
      ))}
      <Snap step={10} lift={explodeLift(shell, VAULT_ANCHOR)}>
        <Vault />
      </Snap>
      <Snap step={10} lift={explodeLift(shell, USB_ANCHOR)}>
        <UsbPlug />
      </Snap>
      {/* Penguin: standing on the blue pin, one band above the deck. */}
      <Snap step={12} drop={1.2} lift={explodeLift(shell, 16)}>
        <Penguin />
      </Snap>
    </group>
  );
}
