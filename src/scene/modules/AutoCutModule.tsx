import { useEffect, useMemo, useRef } from 'react';
import { MathUtils } from 'three';
import type { Group, Mesh } from 'three';
import { Build, createMaterial, explodeLift, Lift, Snap } from '../kit/Build';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import { spring, stepSpring, useMotionFrame } from '../motion/motion';
import { useModuleMotion } from './ModuleShell';
import type { ModuleProps } from './moduleLayout';
import { createSharedBeltInstance, getSharedTimelineTexture } from './moduleTextures';

const BELT_X = -0.85;
const BELT_TOP = 6.3 * PLATE;
const BELT_START = -0.72;
const BELT_END = 0.8;
const SILENCE_COUNT = 5;
const SILENCE_PERIOD = 5;
/** Explode anchors (plates): every sub-assembly rises as one rigid group, floor first. */
const FLOOR_ANCHOR = 1;
const CONVEYOR_ANCHOR = 5;
const ARCH_ANCHOR = 9;
const WORKSTATION_ANCHOR = 13.5;

/** Studio wing: tiled floor, roller conveyor with scanner arch, reject bin, desk monitor. */
function buildStudio(accent: string) {
  return moc((m) => {
    m.hold(FLOOR_ANCHOR).step(0).box(-6, 0, -4, 12, 1, 8, accent, { studs: false });
    m.step(1).box(-6, 1, -4, 12, 2, 1, C.darkRed, { studs: false });
    m.tile(-6, 1, -3, 4, 7, C.darkGray, {}, 1);
    m.tile(-2, 1, -3, 4, 4, C.gray).tile(2, 1, -3, 4, 4, C.darkGray);
    m.tile(-2, 1, 1, 4, 2, C.lightGray).box(2, 1, 1, 4, 1, 2, C.gray);
    m.grille(-2, 1, 3, 4, 1, C.pearl, { finish: 'metal' }).tile(2, 1, 3, 4, 1, C.yellow);
    m.box(-6, 3, -4, 2, 1, 1, C.gray).box(4, 3, -4, 2, 1, 1, C.gray);

    // Conveyor: legs, side rails, end rollers.
    m.hold(CONVEYOR_ANCHOR).step(2);
    for (const z of [-3, 3]) {
      m.box(-6, 2, z, 0.6, 3, 1, C.gunmetal, { studs: false }).box(-3.1, 2, z, 0.6, 3, 1, C.gunmetal, { studs: false });
    }
    m.step(3).box(-5.6, 4, -3.8, 2.7, 1.9, 8, C.black, { studs: false });
    m.step(4);
    for (const x of [-6.1, -2.9]) {
      m.tile(x, 5, -4, 0.5, 4, C.yellow, {}, 2).tile(x, 5, 0, 0.5, 4, C.yellow, {}, 2);
      for (const z of [-3.6, 3.9]) m.bar([x - 0.05, 5.4, z], [x + 0.55, 5.4, z], C.pearl, { finish: 'chrome', radius: 0.05 });
    }
    // Scanner arch: straddles the belt, clear of the rails and of the editing desk.
    m.hold(ARCH_ANCHOR).step(8);
    for (const x of [-6.7, -2.3]) {
      m.box(x, 1, -2.1, 0.5, 14, 0.9, accent, { studs: false });
      m.box(x - 0.1, 1, -2.2, 0.7, 1, 1.1, C.black, { studs: false });
    }
    m.box(-6.7, 15, -2.1, 4.9, 2, 0.9, accent, { studs: false });
    m.step(9).tile(-6.2, 17, -2.1, 3.9, 1, C.black).box(-5.4, 14, -1.9, 1.6, 1, 0.6, C.transRed, { finish: 'trans', studs: false });

    // Reject bin for the trimmed silences.
    m.hold(CONVEYOR_ANCHOR).step(5).box(-6, 1, 4.6, 3.2, 1, 2.2, C.gunmetal, { studs: false });
    for (const x of [-6, -3.2]) m.box(x, 2, 4.6, 0.4, 3, 2.2, C.darkGray, { studs: false });
    m.box(-5.6, 2, 6.4, 2.4, 2, 0.4, C.darkGray, { studs: false });
    m.box(-5.2, 2, 5.1, 1, 1, 1, C.lightGray).slope(-4.1, 2, 5, 0.9, 1.5, 1, C.gray, 'left');

    // Editing desk with the framed timeline monitor.
    m.hold(WORKSTATION_ANCHOR).step(6).box(-1.2, 2, -3.4, 4, 1, 2, C.black).box(0.1, 3, -3, 1.4, 4, 0.7, C.gunmetal, { studs: false });
    m.step(7).box(-3.1, 7, -3.1, 8, 1.4, 0.9, C.gunmetal, { studs: false });
    m.box(-3.1, 8.4, -3.1, 0.5, 10, 0.9, C.black, { studs: false }).box(4.4, 8.4, -3.1, 0.5, 10, 0.9, C.black, { studs: false });
    m.box(-2.6, 8.4, -3.1, 7, 10, 0.4, C.black, { studs: false });
    m.step(8).box(-3.1, 18.4, -3.1, 8, 1, 0.9, C.black);
    m.box(3.2, 7.4, -2.3, 0.7, 0.6, 0.2, C.transGreen, { finish: 'glow', studs: false });
    // Keyboard and coffee.
    m.hold(7).step(10).box(-0.6, 2, -0.8, 3, 0.7, 1.2, C.lightGray, { studs: false });
    for (let col = 0; col < 8; col++) {
      for (let row = 0; row < 2; row++) m.box(-0.45 + col * 0.34, 2.7, -0.65 + row * 0.5, 0.26, 0.35, 0.38, C.black, { studs: false });
    }
    m.round(3.4, 2, -0.6, 1, 2.6, C.white, { studs: false }).round(3.55, 4.4, -0.45, 0.7, 0.3, C.brown, { studs: false });
    m.ring(4.5, 3.3, -0.1, 0.7, C.white, { radius: 0.016 });
  });
}

const TRIPOD_ANCHOR = 3;
const PAN_ANCHOR = 6;
const CAMERA_ANCHOR = 10.5;

const CAMERA_BODY = moc((m) => {
  // Tripod: three legs, spreader (one rigid sub-assembly).
  m.hold(TRIPOD_ANCHOR);
  for (let index = 0; index < 3; index++) {
    const angle = index * ((Math.PI * 2) / 3) + 0.5;
    const x = Math.cos(angle) * 2;
    const z = Math.sin(angle) * 2;
    m.step(5).bar([x, 1.4, z], [0, 10, 0], C.pearl, { finish: 'metal', radius: 0.022 });
    m.round(x - 0.3, 1, z - 0.3, 0.6, 0.6, C.black, { studs: false });
    m.bar([x * 0.5, 5.6, z * 0.5], [0, 5.6, 0], C.gunmetal);
  }
  // Pan head and mounting plate.
  m.hold(PAN_ANCHOR).step(6).round(-0.6, 9.5, -0.6, 1.2, 1, C.black, { studs: false });
  m.step(8).box(-1.1, 10.5, -1.6, 2.2, 1, 3.2, C.black, { studs: false });
  // Camera body with lens, handle and viewfinder.
  m.hold(CAMERA_ANCHOR).step(9).box(-1.1, 11.5, -1.6, 2.2, 3, 3.2, C.gunmetal, { studs: false });
  m.tile(-1.2, 12.3, -1.4, 0.2, 2.4, C.red, {}, 1.4);
  m.grille(1.1, 12, -1.2, 0.25, 2, C.black).box(1.1, 12.8, -1.2, 0.3, 1.4, 1.8, C.darkGray, { studs: false });
  m.step(10).curve(-1.1, 14.5, -1.6, 2.2, 1.2, 1.6, C.gunmetal, 'back').tile(-1.1, 14.5, 0, 2.2, 1.6, C.black);
  m.bar([-0.5, 15.8, -0.6], [-0.5, 17, -0.3], C.pearl, { finish: 'metal' }).bar([-0.5, 17, -0.3], [-0.5, 17, 1], C.black, { radius: 0.026 });
  // Lens stack, hood and glass.
  m.step(11).disc(0, 13, 1.95, 1.5, 0.7, C.black).disc(0, 13, 2.45, 1.2, 0.4, C.pearl, { finish: 'metal' });
  m.disc(0, 13, 2.9, 1.5, 0.5, C.black).ring(0, 13, 3.2, 1.35, C.gunmetal, { radius: 0.028 });
  m.disc(0, 13, 3.17, 0.95, 0.08, C.transBlue, { finish: 'trans' });
  // Viewfinder.
  m.box(-1.6, 13.4, -1.6, 0.5, 1.2, 1.6, C.black, { studs: false }).disc(-1.35, 14, -1.75, 0.55, 0.3, C.darkGray);
});

const REEL = moc((m) => {
  m.ring(0, 0, 0, 1.9, C.black, { radius: 0.03 });
  for (let index = 0; index < 3; index++) {
    const angle = (index * Math.PI) / 3;
    const x = Math.cos(angle) * 0.9;
    const y = Math.sin(angle) * 2.25;
    m.bar([-x, -y, 0], [x, y, 0], C.lightGray, { finish: 'metal', radius: 0.018 });
  }
  m.disc(0, 0, 0, 0.6, 0.5, C.yellow);
});

const CLAPPER = moc((m) => {
  m.box(-1.2, 0, -0.15, 2.4, 4, 0.3, C.black, { studs: false });
  for (const y of [1, 2.2]) m.box(-0.85, y, 0.15, 1.7, 0.18, 0.06, C.white, { studs: false });
  m.box(-1.2, 4, -0.15, 2.4, 0.9, 0.3, C.black, { studs: false });
  for (const x of [-0.75, 0.15]) m.box(x, 4, 0.14, 0.5, 0.9, 0.08, C.white, { studs: false });
});

const CLAPSTICK = moc((m) => {
  m.box(0, 0, -0.16, 2.4, 0.9, 0.32, C.black, { studs: false });
  for (const x of [0.45, 1.35]) m.box(x, 0, 0.15, 0.5, 0.9, 0.08, C.white, { studs: false });
  m.disc(0.15, 0.45, 0.2, 0.3, 0.12, C.lightGray, { finish: 'chrome' });
});

const SILENCE = [
  moc((m) => { m.box(-0.5, 0, -0.5, 1, 2, 1, C.lightGray); }),
  moc((m) => { m.tile(-0.5, 0, -1, 1, 2, C.gray, {}, 2); }),
  moc((m) => { m.round(-0.5, 0, -0.5, 1, 2, C.pearl); }),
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
      BELT_TOP - 0.52 * fall * fall,
      MathUtils.lerp(BELT_START, BELT_END, ride) + fall * 0.34,
    );
    group.current.rotation.x = fall * 2.1;
    group.current.scale.setScalar(Math.max(0.0001, MathUtils.smoothstep(progress, 0, 0.05)
      * (1 - MathUtils.smoothstep(fall, 0.75, 1))));
  });

  return (
    <group ref={group}>
      <Build pieces={SILENCE[index % SILENCE.length]} />
    </group>
  );
}

function Conveyor() {
  const belt = useMemo(createSharedBeltInstance, []);
  const scanner = useRef<Mesh>(null);
  const beam = useMemo(() => createMaterial(C.transRed, 'glow'), []);
  belt.repeat.set(1, 5);

  useEffect(() => () => { belt.dispose(); beam.dispose(); }, [beam, belt]);

  useMotionFrame((time, delta, reduced) => {
    if (reduced) return;
    // Matches the bricks' travel speed: the belt surface advances toward +z.
    belt.offset.y += delta * (BELT_END - BELT_START) / SILENCE_PERIOD / 0.84 * (5 / 1.6);
    if (scanner.current) scanner.current.position.x = BELT_X + Math.sin(time * 2.6) * 0.2;
  });

  return (
    <group>
      <mesh position={[BELT_X, BELT_TOP - 0.006, 0.02]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[0.52, 1.6]} />
        <meshStandardMaterial map={belt} roughness={0.75} />
      </mesh>
      {Array.from({ length: SILENCE_COUNT }, (_, index) => <SilenceBrick key={index} index={index} />)}
      <mesh ref={scanner} material={beam} position={[BELT_X, BELT_TOP + 0.01, -0.39]} userData={{ noDim: true }}>
        <boxGeometry args={[0.07, 0.008, 0.05]} />
      </mesh>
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
    playhead.current.position.x = MathUtils.lerp(-0.51, 0.6, head.current);
  });

  return (
    <group position={[0.9 * U, 13.4 * PLATE, -2.66 * U]}>
      <mesh>
        <planeGeometry args={[1.36, 0.78]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
      <mesh ref={playhead} position={[-0.51, 0.02, 0.006]} userData={{ noDim: true }}>
        <boxGeometry args={[0.012, 0.52, 0.008]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </mesh>
    </group>
  );
}

function FilmCamera({ lift }: { lift: number }) {
  const motion = useModuleMotion();
  const head = useRef<Group>(null);
  const reels = useRef<(Group | null)[]>([]);
  const pan = useRef(spring()).current;
  const record = useMemo(() => createMaterial(C.transRed, 'glow'), []);
  const angle = useRef(0);

  useEffect(() => () => record.dispose(), [record]);
  useMotionFrame((time, delta, reduced) => {
    const active = Math.max(motion.hover, motion.select);
    if (!reduced) angle.current += delta * active * 5;
    reels.current.forEach((reel, index) => { if (reel) reel.rotation.z = angle.current * (index ? 0.8 : 1); });
    // The camera swings to face the viewer when the module is hovered or opened.
    stepSpring(pan, active > 0.5 ? 0.6 : 0, delta, 80, 12);
    if (head.current) head.current.rotation.y = pan.value;
    record.emissiveIntensity = (reduced || Math.sin(time * 3.1) > 0 ? 2.4 : 0.2) * (1 - 0.8 * motion.dim);
  });

  return (
    <group position={[0.84, 0, 0.3]} rotation-y={-0.75}>
      <Build pieces={CAMERA_BODY} />
      <Snap step={11} lift={lift}>
        <group ref={head}>
          <mesh material={record} position={[-0.6 * U, 13.8 * PLATE, 1.62 * U]} userData={{ noDim: true }}>
            <sphereGeometry args={[0.028, 10, 8]} />
          </mesh>
          {[[-0.1, 19.4, -1.3], [-0.1, 18.6, 0.9]].map(([x, y, z], index) => (
            <group key={index} position={[x * U, y * PLATE, z * U]} rotation-y={Math.PI / 2}>
              <group ref={(node) => { reels.current[index] = node; }} scale={index ? 0.86 : 1}>
                <Build pieces={REEL} />
              </group>
            </group>
          ))}
        </group>
      </Snap>
    </group>
  );
}

function Clapperboard() {
  const motion = useModuleMotion();
  const stick = useRef<Group>(null);
  const open = useRef(spring(0.5)).current;
  const state = useRef({ hovered: false, until: 0 }).current;

  useMotionFrame((time, delta, reduced) => {
    if (!stick.current || reduced) return;
    const hovered = motion.hover > 0.5;
    if (hovered && !state.hovered) state.until = time + 0.35;
    state.hovered = hovered;
    // Rests open, snaps shut (the "cut") every few seconds and on hover.
    const shut = time < state.until || time % 4.6 > 4.25;
    stepSpring(open, shut ? 0 : 0.5, delta, shut ? 700 : 90, shut ? 24 : 12);
    stick.current.rotation.z = Math.abs(open.value);
  });

  return (
    <group position={[0.2, 2 * PLATE, 0.62]} rotation-y={0.25}>
      <Build pieces={CLAPPER} />
      <Lift by={explodeLift(CLAPPER, 4.95)}>
        <group ref={stick} position={[-1.2 * U, 4.95 * PLATE, 0]}>
          <Build pieces={CLAPSTICK} />
        </group>
      </Lift>
    </group>
  );
}

export function AutoCutModule({ project }: ModuleProps) {
  const studio = useMemo(() => buildStudio(project.color), [project.color]);

  return (
    <group>
      <Build pieces={studio} />
      <Snap step={8} lift={explodeLift(studio, WORKSTATION_ANCHOR)}>
        <TimelineScreen />
      </Snap>
      <Snap step={11} lift={explodeLift(studio, CONVEYOR_ANCHOR)}>
        <Conveyor />
      </Snap>
      <Lift by={explodeLift(studio, FLOOR_ANCHOR)}>
        <Snap step={11}>
          <Clapperboard />
        </Snap>
        <FilmCamera lift={explodeLift(CAMERA_BODY, CAMERA_ANCHOR)} />
      </Lift>
    </group>
  );
}
