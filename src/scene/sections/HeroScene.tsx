import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { MathUtils } from 'three';
import type { Group, Mesh, MeshBasicMaterial, Texture } from 'three';
import type { Vec3Tuple } from '../../data/projects';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { AssemblyContext, Build, Snap } from '../kit/Build';
import { Nudge } from '../kit/Nudge';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import {
  prefersReducedMotion, spring, stepDelay, stepSpring, useAssemblyTime, useMotionFrame,
} from '../motion/motion';
import type { AssemblyClock } from '../motion/motion';
import { HERO_DESK_MODEL_PATH } from '../models/registry';
import { STUD_PITCH } from '../primitives/legoMetrics';
import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { LegoModelSlot } from '../primitives/LegoModelSlot';
import { ProceduralMinifig } from '../primitives/ProceduralMinifig';
import { createTerminalTexture, createViewportTexture } from '../primitives/screenTextures';

const WOOD = '#cf9f6b';
const WOOD_LIGHT = '#e9c795';
const WOOD_DARK = '#9b6f47';
const SURFACE_Y = 24 * PLATE;
const SEAT_Y = 1.31;
const CHAIR_X = -1.92;
const CHAIR_Z = 1.42;
const CHAIR_ANGLE = 2.68;

/** Desk in studs: two slim legs, a three-drawer pedestal and a tiled top (depth is centred). */
const DESK = moc((m) => {
  // Left frame.
  m.step(0).box(-15, 0, -8, 3, 1, 16, C.gunmetal);
  for (const z of [-7, 5]) {
    m.step(1).box(-14.5, 1, z, 2, 9, 2, C.darkGray, { studs: false });
    m.step(2).box(-14.5, 10, z, 2, 10, 2, C.darkGray, { studs: false });
  }
  m.step(2).box(-14, 9, -5, 1, 1.5, 10, C.gunmetal, { studs: false });
  // Pedestal: plinth, carcass recessed behind proud drawer fronts.
  m.step(0).box(4.5, 0, -7.5, 11, 2, 15, C.black, { studs: false });
  for (let drawer = 0; drawer < 3; drawer++) {
    const y = 2 + drawer * 6;
    const course = m.step(1 + drawer);
    course.box(4, y, -8, 12, 6, 2, WOOD, { studs: false });
    course.box(4, y, -6, 2, 6, 12, WOOD, { studs: false }).box(14, y, -6, 2, 6, 12, WOOD, { studs: false });
    course.box(6, y, -6, 8, 6, 12, WOOD_DARK, { studs: false }).box(6, y, 6, 8, 6, 1, C.black, { studs: false });
    const front = m.step(2 + drawer);
    front.box(4.2, y + 0.3, 6.6, 5.8, 4, 1.6, WOOD_LIGHT, { studs: false }).box(10, y + 0.3, 6.6, 5.8, 4, 1.6, WOOD_LIGHT, { studs: false });
    front.tile(4.2, y + 4.3, 6.6, 11.6, 1.6, WOOD, {}, 1.4);
    for (const x of [8.2, 11.4]) front.box(x, y + 2, 8.1, 0.4, 0.8, 0.5, C.pearl, { finish: 'metal', studs: false });
    front.bar([8.2, y + 2.4, 8.75], [11.8, y + 2.4, 8.75], C.pearl, { finish: 'chrome', radius: 0.028 });
  }
  // Worktop: sub-plate, dark edge band, then plank tiles laid in a running bond.
  m.step(5).box(-16, 20, -8, 32, 2, 16, WOOD_DARK, { studs: false });
  m.step(6);
  for (let row = 0; row < 6; row++) {
    const z = -8 + row * 2.5;
    const offset = row % 2 ? 3 : 0;
    for (let x = -16 - offset; x < 16; x += 8) {
      const from = Math.max(-16, x);
      const length = Math.min(16, x + 8) - from;
      if (length > 0) m.tile(from, 22, z, length, row === 5 ? 1 : 2.5, (row + x) % 3 ? WOOD_LIGHT : '#e2bd89', {}, 2);
    }
  }
  m.step(7).tile(-16, 22, 5.5, 32, 2.5, WOOD_LIGHT, {}, 2);
  // Back shelf lip with studs, plus a cable grommet.
  m.step(7).box(-16, 24, -8, 4, 1, 1, WOOD).box(12, 24, -8, 4, 1, 1, WOOD);
  m.round(-1, 24, -7.6, 2, 0.4, C.black, { studs: false });
});

const MONITOR = moc((m) => {
  m.step(0).box(-2.5, 0, -1.6, 5, 1, 3, C.black, { studs: false });
  m.tile(-2.5, 1, -1.6, 5, 0.8, C.gunmetal, {}, 0.5).box(-0.6, 1, -0.9, 1.2, 8, 0.9, C.gunmetal, { studs: false });
  m.step(1).box(-1.2, 6, -0.2, 2.4, 6, 0.9, C.darkGray, { studs: false });
  m.step(2).box(-5.6, 2.8, 0.5, 11.2, 17, 0.5, C.black, { studs: false });
  m.grille(-3, 19.8, 0.3, 6, 0.7, C.gunmetal);
  m.step(3).box(-5.6, 2.8, 1, 11.2, 1.8, 0.45, C.gunmetal, { studs: false }).box(-5.6, 18.8, 1, 11.2, 1, 0.45, C.gunmetal, { studs: false });
  m.box(-5.6, 4.6, 1, 0.3, 14.2, 0.45, C.gunmetal, { studs: false }).box(5.3, 4.6, 1, 0.3, 14.2, 0.45, C.gunmetal, { studs: false });
  m.box(4.4, 3.4, 1.45, 0.3, 0.6, 0.12, C.transGreen, { finish: 'glow', studs: false });
});

const KEYBOARD = moc((m) => {
  m.step(0).box(-4.2, 0, -1.8, 8.4, 1, 3.6, C.gunmetal, { studs: false });
  m.step(1);
  const rows = [12, 11, 10];
  rows.forEach((count, row) => {
    const width = 7.6 / count;
    for (let key = 0; key < count; key++) {
      const accent = (row === 0 && key === 0) || (row === 1 && key === count - 1);
      m.tile(-3.8 + key * width, 1, -1.55 + row * 0.75, width - 0.06, 0.68,
        accent ? C.yellow : key === 0 || key === count - 1 ? C.gray : '#d5d9df', {}, 0.7);
    }
  });
  m.tile(-3.8, 1, 0.75, 1.6, 0.7, C.gray, {}, 0.7).tile(-2.1, 1, 0.75, 4.2, 0.7, '#d5d9df', {}, 0.7).tile(2.2, 1, 0.75, 1.6, 0.7, C.red, {}, 0.7);
});

const MOUSE = moc((m) => {
  m.step(0).box(-0.8, 0, -1.2, 1.6, 0.6, 2.4, C.black, { studs: false });
  m.step(1).curve(-0.8, 0.6, -0.1, 1.6, 1.6, 1.3, C.gunmetal, 'back').curve(-0.8, 0.6, -1.2, 1.6, 1.2, 1.1, C.darkGray, 'front');
  m.disc(0, 2, -0.15, 0.4, 0.3, C.yellow);
});

const MUG = moc((m) => {
  m.step(0).round(-1.1, 0, -1.1, 2.2, 1, C.white, { studs: false });
  m.step(1).round(-1, 1, -1, 2, 3, C.yellow, { studs: false }).ring(1.25, 2.6, 0, 1.1, C.yellow, { radius: 0.03 });
  m.step(2).round(-1.05, 4, -1.05, 2.1, 0.6, C.yellow, { studs: false }).round(-0.75, 4.55, -0.75, 1.5, 0.15, C.brown, { studs: false });
});

const CHAIR_BASE = moc((m) => {
  for (let index = 0; index < 5; index++) {
    const angle = (index / 5) * Math.PI * 2;
    const x = Math.sin(angle) * 3;
    const z = Math.cos(angle) * 3;
    m.step(0).bar([0, 3, 0], [x, 2.2, z], C.gunmetal, { radius: 0.05 });
    m.round(x - 0.5, 0, z - 0.5, 1, 1.6, C.black, { studs: false }).box(x - 0.35, 1.6, z - 0.35, 0.7, 0.8, 0.7, C.pearl, { finish: 'metal' });
  }
  m.step(1).round(-0.9, 2.5, -0.9, 1.8, 2, C.gunmetal, { studs: false });
  m.round(-0.5, 4.5, -0.5, 1, 7, C.pearl, { finish: 'chrome', studs: false });
  m.step(2).round(-1.6, 11.5, -1.6, 3.2, 1, C.black, { studs: false });
});

/** Seat and backrest; its top cushion lands at the minifig's hip height (16.4 plates). */
const CHAIR_SEAT = moc((m) => {
  m.step(3).box(-2.7, 12.5, -2.5, 5.4, 1.4, 5, C.gunmetal, { studs: false });
  m.step(4).tile(-2.7, 13.9, -2.5, 2.7, 5, C.red, {}, 2.4).tile(0, 13.9, -2.5, 2.7, 5, C.red, {}, 2.4);
  m.step(5);
  for (const x of [-3.2, 2.7]) {
    m.box(x, 13, -0.6, 0.5, 5.5, 0.7, C.black, { studs: false }).tile(x - 0.1, 18.5, -1.4, 0.7, 2.8, C.gunmetal, {}, 1);
  }
  m.step(5).box(-0.6, 13, -3.2, 1.2, 9, 0.7, C.black, { studs: false });
  m.step(6).box(-2.5, 19, -3.3, 5, 8, 0.8, C.gunmetal, { studs: false });
  m.step(7).tile(-2.2, 20, -2.55, 2.1, 0.35, C.red, {}, 6).tile(0.1, 20, -2.55, 2.1, 0.35, C.red, {}, 6);
  m.curve(-2.5, 27, -3.3, 5, 2, 0.8, C.gunmetal, 'front');
});

/**
 * Loose bricks drifting in zero gravity around the desk. Sizes are real 1x1 / 2x1 / 1x2 bricks and
 * plates in the original scene metric (STUD_PITCH / PLATE_HEIGHT / BRICK_HEIGHT), so every stud reads.
 */
const FLOATER_SCALE = STUD_PITCH / U;
const floater = (center: Vec3Tuple, color: string, w: number, d: number, brick: boolean) => {
  const h = brick ? 3 : 1;
  return { center, w, d, h, pieces: moc((m) => { m.box(-w / 2, 0, -d / 2, w, h, d, color); }) };
};
const FLOATERS = [
  floater([-4.4, 2.75, -0.75], '#f5c518', 2, 1, false),
  floater([-2.4, 3.62, -2.1], '#1e64c8', 1, 1, true),
  floater([0.15, 3.92, -2.45], '#d92b2b', 2, 1, false),
  floater([2.58, 3.43, -2.12], '#1f9d55', 2, 1, true),
  floater([4.2, 2.33, -0.78], '#f5c518', 1, 1, false),
  floater([4.5, 0.66, 1.76], '#1e64c8', 2, 1, false),
  floater([2.03, 0.37, 2.24], '#d92b2b', 1, 1, false),
  floater([-3.28, 0.52, 2.04], '#1f9d55', 1, 2, false),
  floater([-3.9, 1.34, 0.88], '#d92b2b', 1, 1, false),
];

function FloatingBrick({ piece, index }: { piece: (typeof FLOATERS)[number]; index: number }) {
  const group = useRef<Group>(null);
  const phase = index * 2.13;

  useMotionFrame((time, _, reduced) => {
    const node = group.current;
    if (!node) return;
    const t = time * (0.75 + index * 0.04);
    const sway = reduced ? 0 : 1;
    node.position.set(
      piece.center[0] + sway * 0.11 * Math.cos(t * 0.7 + phase),
      piece.center[1] + sway * (0.17 * Math.sin(t + phase) + 0.043 * Math.sin(2.2 * t + phase)),
      piece.center[2] + sway * 0.11 * Math.sin(t * 0.62 + phase),
    );
    node.rotation.set(
      0.22 + sway * 0.15 * Math.sin(t + phase),
      index * 0.67 + sway * t * 0.43,
      sway * 0.24 * Math.cos(t + phase),
    );
  });

  return (
    <group ref={group} position={piece.center}>
      <group scale={FLOATER_SCALE}>
        <group position-y={-(piece.h * PLATE) / 2}>
          <Build pieces={piece.pieces} spreadGap={0} />
        </group>
      </group>
    </group>
  );
}

/** One object on the desk: pulls apart in exploded view and builds itself on its own beat. */
function Prop({
  at, spread, step, clock, children,
}: {
  at: Vec3Tuple;
  spread: Vec3Tuple;
  step: number;
  clock: AssemblyClock;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);
  const apart = useRef(spring()).current;
  const assembly = useMemo(() => ({ clock, delay: stepDelay(step) }), [clock, step]);

  useMotionFrame((_, delta, reduced) => {
    if (!group.current) return;
    const target = usePortfolioStore.getState().isExploded ? 1 : 0;
    if (reduced) apart.value = target;
    else stepSpring(apart, target, delta, 130, 15);
    group.current.position.set(
      at[0] + spread[0] * apart.value,
      at[1] + spread[1] * apart.value,
      at[2] + spread[2] * apart.value,
    );
  });

  return (
    <group ref={group} position={at}>
      <AssemblyContext.Provider value={assembly}>{children}</AssemblyContext.Provider>
    </group>
  );
}

function SwivelChair() {
  const swivel = useRef<Group>(null);
  const turn = useRef(spring()).current;
  const hovered = useRef(false);

  useMotionFrame((_, delta, reduced) => {
    if (!swivel.current || reduced) return;
    // The seat (not the base) gives under the cursor and swings back.
    stepSpring(turn, hovered.current ? 0.22 : 0, delta, 60, 7);
    swivel.current.rotation.y = turn.value;
  });

  return (
    <group
      rotation-y={CHAIR_ANGLE}
      onPointerOver={(event) => { event.stopPropagation(); hovered.current = true; }}
      onPointerOut={() => { hovered.current = false; }}
    >
      <Build pieces={CHAIR_BASE} />
      <group ref={swivel}>
        <Build pieces={CHAIR_SEAT} />
      </group>
    </group>
  );
}

function Monitor({ image, yaw, cursor }: { image: Texture; yaw: number; cursor?: boolean }) {
  const display = useRef<MeshBasicMaterial>(null!);
  const caret = useRef<Mesh>(null);
  useFrame(({ clock }, delta) => {
    const brightness = usePortfolioStore.getState().theme === 'dark' ? 1.24 : 1;
    display.current.color.setScalar(MathUtils.damp(display.current.color.r, brightness, 10, delta));
    if (caret.current) caret.current.visible = prefersReducedMotion() || clock.elapsedTime % 1.1 < 0.6;
  });
  return (
    <group rotation-y={yaw}>
      <Build pieces={MONITOR} />
      <Snap step={4} position={[0, 11.7 * PLATE, 0.296]} drop={0.3}>
        <mesh>
          <planeGeometry args={[2.12, 1.13]} />
          <meshBasicMaterial ref={display} map={image} toneMapped={false} />
        </mesh>
        {cursor && (
          <mesh ref={caret} position={[-0.56, 0.085, 0.003]}>
            <planeGeometry args={[0.04, 0.07]} />
            <meshBasicMaterial color="#c4dfff" toneMapped={false} />
          </mesh>
        )}
      </Snap>
    </group>
  );
}

export function HeroScene() {
  const clock = useAssemblyTime(1);
  const isExploded = usePortfolioStore((state) => state.isExploded);
  const terminal = useMemo(createTerminalTexture, []);
  const viewport = useMemo(createViewportTexture, []);
  useEffect(() => () => {
    terminal.dispose();
    viewport.dispose();
  }, [terminal, viewport]);

  return (
    <>
      <LegoModelSlot
        modelPath={HERO_DESK_MODEL_PATH}
        isExploded={isExploded}
        fallback={(
          <>
            <Prop clock={clock} at={[0, 0, -0.43]} spread={[0, 0, 0]} step={0}>
              <Build pieces={DESK} spreadGap={0} />
            </Prop>
            <Prop clock={clock} at={[CHAIR_X, 0, CHAIR_Z]} spread={[-0.65, 0, 0.92]} step={2}>
              <SwivelChair />
            </Prop>
          </>
        )}
      />
      <Prop clock={clock} at={[2.81, SURFACE_Y, -0.48]} spread={[0, 0.6, -0.55]} step={8}>
        <Snap step={0}><LegoLightFixture variant="desk" rotation-y={Math.PI} power={13} /></Snap>
      </Prop>
      <Prop clock={clock} at={[-1.29, SURFACE_Y, -1.07]} spread={[-1.15, 0.88, -0.62]} step={8}>
        <Monitor image={terminal} yaw={0.2} cursor />
      </Prop>
      <Prop clock={clock} at={[1.18, SURFACE_Y, -1.05]} spread={[1.22, 0.93, -0.75]} step={9}>
        <Monitor image={viewport} yaw={-0.19} />
      </Prop>
      <Prop clock={clock} at={[-1.35, SURFACE_Y, 0.35]} spread={[0.15, 0.8, 0.5]} step={11}>
        <Nudge rotation-y={-0.46} strength={0.5}><Build pieces={KEYBOARD} /></Nudge>
      </Prop>
      <Prop clock={clock} at={[0.07, SURFACE_Y, 0.57]} spread={[0.6, 0.54, 0.74]} step={12}>
        <Nudge rotation-y={0.15}><Build pieces={MOUSE} /></Nudge>
      </Prop>
      <Prop clock={clock} at={[2.57, SURFACE_Y, 0.5]} spread={[0.91, 0.42, 0.52]} step={13}>
        <Nudge><Build pieces={MUG} /></Nudge>
      </Prop>
      <Prop clock={clock} at={[CHAIR_X, SEAT_Y, CHAIR_Z]} spread={[-0.54, 1.45, 0.7]} step={14}>
        <Snap step={0} drop={1.1}>
          <group rotation-y={CHAIR_ANGLE}>
            <ProceduralMinifig pose="sitting" position={[0, -0.45, -0.06]} />
          </group>
        </Snap>
      </Prop>
      {FLOATERS.map((piece, index) => <FloatingBrick key={index} piece={piece} index={index} />)}
    </>
  );
}
