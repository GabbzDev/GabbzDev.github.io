import { useEffect, useMemo, useRef } from 'react';
import { MathUtils } from 'three';
import type { Group, Mesh } from 'three';
import { Build, createMaterial, Lift, Snap } from '../kit/Build';
import { explodeLifts, volumesOf } from '../kit/explode';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import { spring, stepSpring, useMotionFrame } from '../motion/motion';
import { useModuleMotion } from './ModuleShell';
import type { ModuleProps } from './moduleLayout';
import { createSharedBeltInstance, getSharedTimelineTexture } from './moduleTextures';

const S = { studs: false };

/** Heights in plates: sound stage 0-6, desk surface 12, screen 15-28. */
const FLOOR = 6;
const DESK_TOP = FLOOR + 6;
const BELT_X = 6 * U;
const BELT_TOP = 10 * PLATE + 0.004;
const BELT_START = -3.6 * U;
const BELT_END = 1.75 * U;
const SILENCE_COUNT = 5;
const SILENCE_PERIOD = 5;
const TRIPOD = { x: -6.5, z: 1.5 };

/** Raised sound stage with a film-strip edge: 16 x 8 studs. */
function buildStage(accent: string) {
  return moc((m) => {
    m.step(0).box(-8, 0, -4, 16, 1, 8, C.black, S);
    m.step(1).box(-7, 1, -3, 14, 3, 6, C.black, S);
    for (let x = -8; x < 8; x += 4) m.box(x, 1, 3, 4, 3, 1, accent, S).box(x, 1, -4, 4, 3, 1, accent, S);
    for (const x of [-8, 7]) m.box(x, 1, -3, 1, 3, 3, accent, S).box(x, 1, 0, 1, 3, 3, accent, S);
    m.step(2).box(-8, 4, -4, 16, 1, 7, C.gunmetal, S);
    for (let x = -8; x < 8; x++) m.box(x, 4, 3, 1, 1, 1, x % 2 ? C.white : C.black, S);
    m.step(3);
    for (let x = -8; x < 8; x += 4) {
      for (const z of [-4, 0]) m.tile(x, 5, z, 4, 4, (x / 4 + z / 4) % 2 ? C.gray : C.lightGray);
    }
  });
}

/** Everything bolted to the stage: grading desk, speaker, conveyor and reject bin. */
const WORKSHOP = moc((m) => {
  // Desk on two panels with a cable tray behind.
  m.step(4);
  for (const x of [-5, 3]) m.box(x, FLOOR, -3, 1, 5, 3, C.gunmetal, S);
  m.box(-4, FLOOR + 2, -3, 7, 3, 1, C.black, S);
  m.step(5).tile(-5, FLOOR + 5, -3, 5, 3, C.white).tile(0, FLOOR + 5, -3, 4, 3, C.white);
  // Colour-grading panel with its three trackballs, and a mug.
  m.step(8).box(-4, DESK_TOP, -1.4, 5, 0.8, 1.3, C.gunmetal, S);
  [C.red, C.green, C.blue].forEach((color, index) => m.dome(-3.75 + index * 1.6, DESK_TOP + 0.8, -1.25, 1, 1.3, color));
  m.step(9).round(2, DESK_TOP, -1.3, 1, 2.4, C.yellow, S).round(2.15, DESK_TOP + 2.35, -1.15, 0.7, 0.15, C.brown, S);
  // Studio speaker.
  m.step(5).box(-8, FLOOR, -4, 2, 1, 2, C.gunmetal, S).box(-8, FLOOR + 1, -4, 2, 7, 2, C.black, S);
  m.step(6).tile(-8, FLOOR + 8, -4, 2, 2, C.gunmetal);
  m.disc(-7, FLOOR + 3.4, -1.92, 1.5, 0.16, C.gunmetal).disc(-7, FLOOR + 3.4, -1.82, 0.8, 0.12, C.yellow);
  m.disc(-7, FLOOR + 6.6, -1.92, 0.7, 0.16, C.pearl, { finish: 'metal' });
  // Conveyor: legs, bed, guide rails and end rollers.
  m.step(5).box(5, FLOOR, -4, 2, 3, 1, C.gunmetal, S).box(5, FLOOR, 1, 2, 3, 1, C.gunmetal, S);
  m.beam(5.5, FLOOR, -3, 4, 'z', C.lightGray, 'right');
  m.step(6).box(5.4, FLOOR + 3, -4, 1.2, 1, 6, C.black, S);
  m.step(7);
  for (const x of [5, 6.6]) m.tile(x, FLOOR + 3, -4, 0.4, 3, C.yellow, {}, 2).tile(x, FLOOR + 3, -1, 0.4, 3, C.yellow, {}, 2);
  // Reject bin catching the trimmed silences.
  m.step(6).box(5, FLOOR, 2, 2, 0.6, 2, C.gunmetal, S);
  for (const x of [5, 6.7]) m.box(x, FLOOR + 0.6, 2, 0.3, 2.4, 2, C.gunmetal, S);
  m.box(5.3, FLOOR + 0.6, 3.7, 1.4, 2.4, 0.3, C.gunmetal, S);
  m.step(7).box(5.4, FLOOR + 0.6, 2.5, 1, 1, 1, C.lightGray);
});

/** Scanner arch straddling the belt. */
const buildArch = (accent: string) => moc((m) => {
  for (const x of [4, 7]) {
    for (let brick = 0; brick < 4; brick++) m.step(7 + (brick >> 1)).box(x, FLOOR + brick * 3, -1, 1, 3, 1, brick % 2 ? C.white : accent, S);
  }
  m.step(9).box(4, FLOOR + 12, -1, 4, 3, 1, accent, S);
  m.disc(6, FLOOR + 13.5, 0.05, 0.9, 0.16, C.black).disc(6, FLOOR + 13.5, 0.14, 0.5, 0.1, C.transRed, { finish: 'trans' });
  m.step(10).tile(4, FLOOR + 15, -1, 4, 1, C.black).box(5.4, FLOOR + 11, -0.8, 1.2, 1, 0.6, C.transRed, { ...S, finish: 'trans' });
});

/** Ultra-wide edit monitor, centred on x = -0.5. */
const MONITOR = moc((m) => {
  m.step(8).box(-2, DESK_TOP, -2.9, 3, 1, 1.4, C.black, S).box(-1, DESK_TOP + 1, -2.8, 1, 2, 0.8, C.gunmetal, S);
  m.step(9).box(-5, DESK_TOP + 3, -2.8, 9, 13, 0.6, C.black, S);
  m.step(10).box(-5, DESK_TOP + 3, -2.2, 9, 1, 0.3, C.gunmetal, S).box(-5, DESK_TOP + 15, -2.2, 9, 1, 0.3, C.gunmetal, S);
  for (const x of [-5, 3.3]) m.box(x, DESK_TOP + 4, -2.2, 0.7, 11, 0.3, C.gunmetal, S);
  m.box(3.45, DESK_TOP + 3.3, -1.9, 0.35, 0.4, 0.06, C.transGreen, { ...S, finish: 'glow' });
  // Bias-light bar clipped over the top edge.
  m.step(11).tile(-3, DESK_TOP + 16, -2.8, 5, 0.9, C.gunmetal);
});

/** Cine camera around the tripod axis; y = 0 is the stage floor and the lens looks towards +z. */
const CAMERA = moc((m) => {
  for (let index = 0; index < 3; index++) {
    const angle = index * ((Math.PI * 2) / 3) + Math.PI / 2;
    const x = Math.cos(angle) * 1.2;
    const z = Math.sin(angle) * 1.2;
    m.step(5).round(x - 0.3, 0, z - 0.3, 0.6, 0.5, C.black, S).bar([x, 0.5, z], [0, 9, 0], C.pearl, { finish: 'metal', radius: 0.024 });
    m.bar([x * 0.5, 4.75, z * 0.5], [0, 4.75, 0], C.gunmetal, { radius: 0.012 });
  }
  m.step(6).round(-0.6, 9, -0.6, 1.2, 1, C.black, S);
  m.step(7).box(-1, 10, -1.5, 2, 1, 3, C.gunmetal, S);
  m.step(8).box(-1, 11, -1.5, 2, 4, 3, C.black, S).box(1, 11.8, -1, 0.2, 2.2, 1.8, C.red, S);
  m.box(-1.3, 13, -1.4, 0.3, 1.4, 1.6, C.gunmetal, S);
  // Matte box, barrel and glass.
  m.step(9).disc(0, 13, 1.75, 1.3, 0.5, C.gunmetal).disc(0, 13, 2.2, 1.05, 0.4, C.pearl, { finish: 'metal' });
  m.step(10).disc(0, 13, 2.6, 1.45, 0.4, C.black).disc(0, 13, 2.84, 1, 0.08, C.transBlue, { finish: 'trans' });
  // Magazine mount the reels turn on.
  m.step(9).box(-0.3, 15, -1.3, 0.6, 1, 2.6, C.gunmetal, S);
  for (const z of [-1, 1]) m.box(-0.15, 16, z - 0.15, 0.3, 2.6, 0.3, C.gunmetal, S);
});

const REEL = moc((m) => {
  m.ring(0, 0, 0, 1.8, C.black, { radius: 0.03 });
  for (let index = 0; index < 3; index++) {
    const angle = (index * Math.PI) / 3;
    const x = Math.cos(angle) * 0.85;
    const y = Math.sin(angle) * 0.85 * 2.5;
    m.bar([-x, -y, 0], [x, y, 0], C.lightGray, { finish: 'metal', radius: 0.018 });
  }
  m.disc(0, 0, 0, 0.6, 0.3, C.yellow);
});

const CLAPPER = moc((m) => {
  m.step(8).box(-1.5, 0, -0.5, 3, 1, 1, C.gunmetal, S);
  m.step(9).box(-1.4, 1, -0.15, 2.8, 4, 0.3, C.black, S);
  for (const y of [2, 3.2]) m.box(-1.1, y, 0.15, 2.2, 0.2, 0.06, C.white, S);
  m.box(-1.4, 5, -0.15, 2.8, 1, 0.3, C.black, S);
  for (const x of [-1, 0, 0.9]) m.box(x, 5, 0.15, 0.45, 1, 0.06, C.white, S);
});

/** Hinged at its left end. */
const CLAPSTICK = moc((m) => {
  m.box(0, 0, -0.15, 2.8, 1, 0.3, C.black, S);
  for (const x of [0.4, 1.3, 2.2]) m.box(x, 0, 0.15, 0.45, 1, 0.06, C.white, S);
  m.disc(0.18, 0.5, 0.2, 0.28, 0.1, C.lightGray, { finish: 'chrome' });
});

const SILENCE = [
  moc((m) => { m.box(-0.5, 0, -0.5, 1, 1, 1, C.lightGray); }),
  moc((m) => { m.tile(-0.5, 0, -0.5, 1, 1, C.white); }),
  moc((m) => { m.round(-0.5, 0, -0.5, 1, 1, C.azure); }),
];

function SilenceBrick({ index }: { index: number }) {
  const group = useRef<Group>(null);

  useMotionFrame((time, _, reduced) => {
    if (!group.current) return;
    const progress = (((reduced ? 0 : time) / SILENCE_PERIOD) + index / SILENCE_COUNT) % 1;
    const ride = Math.min(progress / 0.84, 1);
    const fall = MathUtils.clamp((progress - 0.84) / 0.16, 0, 1);
    group.current.position.set(
      BELT_X,
      BELT_TOP - 0.2 * fall * fall,
      MathUtils.lerp(BELT_START, BELT_END, ride) + fall * 0.24,
    );
    group.current.rotation.x = fall * 1.2;
    group.current.scale.setScalar(Math.max(0.0001, MathUtils.smoothstep(progress, 0, 0.05)
      * (1 - MathUtils.smoothstep(fall, 0.55, 1))));
  });

  return (
    <group ref={group}>
      <Build pieces={SILENCE[index % SILENCE.length]} rigid />
    </group>
  );
}

function Conveyor() {
  const belt = useMemo(() => {
    const texture = createSharedBeltInstance();
    texture.repeat.set(1, 4);
    return texture;
  }, []);

  useEffect(() => () => belt.dispose(), [belt]);
  useMotionFrame((_, delta, reduced) => {
    // Matches the bricks' travel speed: the belt surface advances toward +z.
    if (!reduced) belt.offset.y += delta * (BELT_END - BELT_START) / SILENCE_PERIOD / 0.84 * (4 / (6 * U));
  });

  return (
    <group>
      <mesh position={[BELT_X, BELT_TOP, -U]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[1.2 * U, 6 * U]} />
        <meshStandardMaterial map={belt} roughness={0.75} />
      </mesh>
      {Array.from({ length: SILENCE_COUNT }, (_, index) => <SilenceBrick key={index} index={index} />)}
    </group>
  );
}

function TimelineScreen() {
  const texture = useMemo(getSharedTimelineTexture, []);
  const playhead = useRef<Mesh>(null);
  const motion = useModuleMotion();
  const head = useRef(0);

  useMotionFrame((_, delta, reduced) => {
    if (!playhead.current || reduced) return;
    // Scrubs faster while inspected.
    head.current = (head.current + delta * (0.09 + motion.hover * 0.2 + motion.select * 0.08)) % 1;
    playhead.current.position.x = MathUtils.lerp(-0.57, 0.67, head.current);
  });

  return (
    <group position={[-0.5 * U, (DESK_TOP + 9.5) * PLATE, -2.19 * U]}>
      <mesh>
        <planeGeometry args={[7.6 * U, 11 * PLATE]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh ref={playhead} position={[-0.57, 0.02, 0.006]} userData={{ noDim: true }}>
        <boxGeometry args={[0.013, 0.58, 0.008]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
}

function CineCamera() {
  const motion = useModuleMotion();
  const body = useRef<Group>(null);
  const reels = useRef<(Group | null)[]>([]);
  const pan = useRef(spring()).current;
  const record = useMemo(() => createMaterial(C.transRed, 'glow'), []);
  const angle = useRef(0);

  useEffect(() => () => record.dispose(), [record]);
  useMotionFrame((time, delta, reduced) => {
    const active = Math.max(motion.hover, motion.select);
    if (!reduced) angle.current += delta * (0.5 + active * 4.5);
    for (const reel of reels.current) if (reel) reel.rotation.z = angle.current;
    // The camera swings to face the viewer when the module is hovered or opened.
    stepSpring(pan, active > 0.5 ? -0.3 : 0, delta, 80, 12);
    if (body.current) body.current.rotation.y = 0.5 + pan.value;
    record.emissiveIntensity = (reduced || Math.sin(time * 3.1) > 0 ? 2.4 : 0.2) * (1 - 0.8 * motion.dim);
  });

  return (
    <group ref={body} position={[TRIPOD.x * U, FLOOR * PLATE, TRIPOD.z * U]} rotation-y={0.5}>
      <Build pieces={CAMERA} rigid />
      <Snap step={11}>
        <mesh material={record} position={[0.75 * U, 14.2 * PLATE, 1.52 * U]} userData={{ noDim: true }}>
          <sphereGeometry args={[0.022, 10, 8]} />
        </mesh>
        {[-1, 1].map((z, index) => (
          <group key={z} position={[0.32 * U, 18.4 * PLATE, z * U]} rotation-y={Math.PI / 2}>
            <group ref={(node) => { reels.current[index] = node; }}>
              <Build pieces={REEL} rigid />
            </group>
          </group>
        ))}
      </Snap>
    </group>
  );
}

function Clapperboard() {
  const motion = useModuleMotion();
  const stick = useRef<Group>(null);
  const open = useRef(spring(0.45)).current;
  const state = useRef({ hovered: false, until: 0 }).current;

  useMotionFrame((time, delta, reduced) => {
    if (!stick.current || reduced) return;
    const hovered = motion.hover > 0.5;
    if (hovered && !state.hovered) state.until = time + 0.35;
    state.hovered = hovered;
    // Rests open, snaps shut (the "cut") every few seconds and on hover.
    const shut = time < state.until || time % 4.6 > 4.25;
    stepSpring(open, shut ? 0 : 0.45, delta, shut ? 700 : 90, shut ? 24 : 12);
    stick.current.rotation.z = Math.abs(open.value);
  });

  return (
    <group position={[-1.5 * U, FLOOR * PLATE, 2.5 * U]}>
      <Build pieces={CLAPPER} rigid />
      <Snap step={10}>
        <group ref={stick} position={[-1.4 * U, 6 * PLATE, 0]} rotation-z={0.45}>
          <Build pieces={CLAPSTICK} rigid />
        </group>
      </Snap>
    </group>
  );
}

export function AutoCutModule({ project }: ModuleProps) {
  const { stage, arch, lifts } = useMemo(() => {
    const parts = { stage: buildStage(project.color), arch: buildArch(project.color) };
    return {
      ...parts,
      lifts: explodeLifts([
        volumesOf(parts.stage),
        // Workshop plus the clapperboard (stick open) and the bricks on the belt.
        [...volumesOf(WORKSHOP), [-3, FLOOR, 2, 0, FLOOR + 11, 3], [5.4, 10, -4, 6.6, 12, 4]],
        // Arch and the tripod camera, over its full pan circle.
        [...volumesOf(parts.arch), [-8.6, FLOOR, -1, -4.4, FLOOR + 21, 4.4]],
        volumesOf(MONITOR),
      ]),
    };
  }, [project.color]);

  return (
    <group>
      <Lift by={lifts[0]}><Build pieces={stage} rigid /></Lift>
      <Lift by={lifts[1]}>
        <Build pieces={WORKSHOP} rigid />
        <Snap step={10}><Conveyor /></Snap>
        <Clapperboard />
      </Lift>
      <Lift by={lifts[2]}>
        <Build pieces={arch} rigid />
        <CineCamera />
      </Lift>
      <Lift by={lifts[3]}>
        <Build pieces={MONITOR} rigid />
        <Snap step={10}><TimelineScreen /></Snap>
      </Lift>
    </group>
  );
}
