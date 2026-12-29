import { useThree } from '@react-three/fiber';
import type { ThreeElements } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import type { Group } from 'three';
import { EXPERIENCES } from '../../data/experience';
import type { ExperienceItem } from '../../data/experience';
import { PROFILE } from '../../data/profile';
import type { Vec3Tuple } from '../../data/projects';
import { TRANSLATIONS } from '../../i18n/translations';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { AssemblyContext, Build, Lift, Snap } from '../kit/Build';
import { explodeLifts, useExplodeSpread, volumesOf } from '../kit/explode';
import { Nudge } from '../kit/Nudge';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import { spring, stepSpring, useAssemblyTime, useMotionFrame } from '../motion/motion';
import { createGreetingTexture, createPlacardTexture } from '../modules/moduleTextures';
import { RoundBaseplate } from '../modules/RoundBaseplate';
import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { NightLight } from '../primitives/NightLight';
import { ProceduralMinifig } from '../primitives/ProceduralMinifig';

export const FAREWELL_FRAME = { center: [0, 1.6, 0] as Vec3Tuple, radius: 3.8 };

const S = { studs: false };
/** Positions below are in studs on the baseplate grid, so each foot lands on real studs. */
const DESK_AT = { x: -5, z: -5 };
const PLACARD_AT = { x: -5, z: 8 };
const FIGURE_AT = { x: 4, z: 2.5, turn: 0.2, scale: 0.975 };
const DESK_TOP = 12;

/** Desk (10 x 6 studs): brick trestles, Technic stretchers, modesty panel and a tiled worktop. */
const DESK = moc((m) => {
  for (const x of [-5, 4]) {
    m.step(1).box(x, 0, -3, 1, 1, 6, C.black, S);
    for (const z of [-3, 2]) for (let brick = 0; brick < 3; brick++) m.step(1 + brick).box(x, 1 + brick * 3, z, 1, 3, 1, C.darkBlue, S);
    m.step(3).beam(x, 4, -2, 4, 'z', C.lightGray, 'right');
  }
  m.step(3).box(-4, 5, -3, 8, 5, 1, C.gunmetal, S);
  m.step(4).box(-5, 10, -3, 10, 1, 6, C.gunmetal, S);
  m.step(5).tile(-5, 11, -3, 5, 5, C.white).tile(0, 11, -3, 5, 5, C.white);
  for (const [x, width] of [[-5, 4], [-1, 2], [1, 4]]) m.tile(x, 11, 2, width, 1, C.yellow);
});

const KEYCAP = '#d5d9df';
/** Monitor (centred on x = -1), keyboard, mouse and mug. */
const EQUIPMENT = moc((m) => {
  m.step(6).box(-3, DESK_TOP, -2.6, 4, 1, 2, C.black, S).box(-1.5, DESK_TOP + 1, -2.4, 1, 2, 1, C.gunmetal, S);
  m.step(7).box(-5, DESK_TOP + 3, -2.4, 8, 13, 0.6, C.black, S);
  m.box(-5, DESK_TOP + 3, -1.8, 8, 1.3, 0.3, C.gunmetal, S).box(-5, DESK_TOP + 14.7, -1.8, 8, 1.3, 0.3, C.gunmetal, S);
  for (const x of [-5, 2.7]) m.box(x, DESK_TOP + 4.3, -1.8, 0.3, 10.4, 0.3, C.gunmetal, S);
  m.box(2.2, DESK_TOP + 3.4, -1.5, 0.35, 0.4, 0.06, C.transGreen, { ...S, finish: 'glow' });
  m.step(8).box(-4, DESK_TOP, 0, 6, 0.6, 1.8, C.gunmetal, S);
  const y = DESK_TOP + 0.6;
  for (let col = 0; col < 12; col++) {
    for (let row = 0; row < 2; row++) m.tile(-3.9 + col * 0.485, y, 0.12 + row * 0.54, 0.42, 0.48, col || row ? KEYCAP : C.yellow, {}, 0.5);
  }
  m.tile(-3.9, y, 1.2, 1.4, 0.48, C.gray, {}, 0.5).tile(-2.4, y, 1.2, 2.8, 0.48, KEYCAP, {}, 0.5).tile(0.5, y, 1.2, 1.4, 0.48, C.gray, {}, 0.5);
  m.box(2.4, DESK_TOP, 0.3, 0.8, 0.6, 1.2, C.gunmetal, S).curve(2.4, y, 0.3, 0.8, 0.8, 1.2, C.darkGray, 'front');
  m.step(9).round(3.5, DESK_TOP, 0.7, 1.2, 3, C.yellow, S).round(3.65, DESK_TOP + 2.95, 0.85, 0.9, 0.12, C.brown, S);
  m.ring(4.7, DESK_TOP + 1.6, 1.3, 0.7, C.yellow, { radius: 0.022 });
});

const DESK_LIFTS = explodeLifts([volumesOf(DESK), volumesOf(EQUIPMENT)], 6, 3);

/** Easel foot (10 x 4 studs): two brick masts at the back and a ledge at the front. */
const EASEL = moc((m) => {
  m.step(1).box(-5, 0, -2, 10, 1, 4, C.gunmetal);
  m.step(2).box(-5, 1, 0, 10, 1, 2, C.black, S);
  m.step(3).tile(-5, 2, 1.5, 5, 0.5, C.yellow, {}, 0.8).tile(0, 2, 1.5, 5, 0.5, C.yellow, {}, 0.8);
  for (const x of [-4, 3]) {
    for (let brick = 0; brick < 4; brick++) m.step(2 + (brick >> 1)).box(x, 1 + brick * 3, -2, 1, 3, 1, brick % 2 ? C.darkGray : C.black, S);
    // Clip that holds the back of the panel.
    m.step(4).slope(x, 13, -2, 1, 1.4, 1, C.yellow, 'back').box(x + 0.2, 11, -1, 0.6, 1.4, 0.36, C.pearl, { ...S, finish: 'metal' });
  }
  m.step(4).beam(-3, 4.75, -2, 6, 'x', C.lightGray);
});

/** Tilt of the panel; its bottom edge (local origin) sits on the ledge, against the yellow lip. */
const PANEL_TILT = 0.3;
const PANEL_REST: Vec3Tuple = [0, 2.6 * PLATE, 1.4 * U];
const PANEL_PLATES = 17.5;
const PANEL = moc((m) => {
  m.step(4).box(-6, 0, -0.8, 12, PANEL_PLATES, 0.5, C.gunmetal, S);
  m.step(5).box(-6, 0, -0.3, 12, 1, 0.45, C.black, S).box(-6, PANEL_PLATES - 1, -0.3, 12, 1, 0.45, C.black, S);
  for (const x of [-6, 5.5]) m.box(x, 1, -0.3, 0.5, PANEL_PLATES - 2, 0.45, C.black, S);
  m.step(6);
  for (const [x, color] of [[-6, C.red], [-2, C.yellow], [2, C.blue]] as const) m.tile(x, PANEL_PLATES, -0.8, 4, 0.95, color, {}, 0.8);
});
const EASEL_LIFTS = explodeLifts([volumesOf(EASEL), [[-6, 2, -0.6, 6, 20, 1.6]]], 5, 1);

function Desk() {
  const greeting = useMemo(() => createGreetingTexture(PROFILE.brand), []);
  useEffect(() => () => greeting.dispose(), [greeting]);

  return (
    <group position={[DESK_AT.x * U, 0, DESK_AT.z * U]}>
      <Lift by={DESK_LIFTS[0]}><Build pieces={DESK} rigid /></Lift>
      <Lift by={DESK_LIFTS[1]}>
        <Build pieces={EQUIPMENT} rigid />
        <Snap step={8} position={[-U, (DESK_TOP + 9.5) * PLATE, -1.79 * U]} drop={0.3}>
          <mesh>
            <planeGeometry args={[7.4 * U, 10.4 * PLATE]} />
            <meshBasicMaterial map={greeting} toneMapped={false} />
          </mesh>
        </Snap>
        <Snap step={10}>
          <LegoLightFixture variant="desk" position={[4.1 * U, DESK_TOP * PLATE, -2 * U]} scale={0.6} rotation-y={-1.55} power={8} />
        </Snap>
      </Lift>
    </group>
  );
}

function ContactPlacard() {
  const locale = usePortfolioStore((state) => state.locale);
  const gl = useThree((state) => state.gl);
  const placardTitle = TRANSLATIONS[locale].step4.contactPlacardTitle;
  const contact = useMemo(() => {
    const texture = createPlacardTexture({
      title: placardTitle,
      email: PROFILE.contact.email,
      footer: PROFILE.contact.githubHandle,
    });
    texture.anisotropy = Math.min(16, gl.capabilities.getMaxAnisotropy());
    return texture;
  }, [gl, placardTitle]);
  useEffect(() => () => contact.dispose(), [contact]);

  return (
    <group position={[PLACARD_AT.x * U, 0, PLACARD_AT.z * U]}>
      <Lift by={EASEL_LIFTS[0]}><Build pieces={EASEL} rigid /></Lift>
      <Lift by={EASEL_LIFTS[1]}>
        <group position={PANEL_REST} rotation-x={-PANEL_TILT}>
          <Build pieces={PANEL} rigid />
          <Snap step={6} position={[0, (PANEL_PLATES / 2) * PLATE, -0.28 * U]} drop={0.3}>
            <mesh>
              <planeGeometry args={[11 * U, 11 * U * 9 / 16]} />
              <meshBasicMaterial map={contact} toneMapped={false} />
            </mesh>
          </Snap>
        </group>
      </Lift>
    </group>
  );
}

/** Pedestals: position in studs and number of one-brick drums in the column. */
const PEDESTALS: Record<string, { x: number; z: number; drums: number }> = {
  'undb-software-house': { x: -12, z: -2, drums: 4 },
  lasete: { x: 9, z: -8, drums: 6 },
  kodland: { x: 12, z: -1, drums: 2 },
};
const PEDESTAL_FOOT = 2;
const pedestalTop = (drums: number) => PEDESTAL_FOOT + drums * 3 + 2;

/** Museum pedestal: studded 4 x 4 foot, drum column and a round display plate in the accent colour. */
function buildPedestal(drums: number, accent: string) {
  return moc((m) => {
    m.box(-2, 0, -2, 4, 1, 4, C.gunmetal);
    m.step(1).round(-1.5, 1, -1.5, 3, 1, accent, S);
    for (let drum = 0; drum < drums; drum++) {
      m.step(2 + (drum >> 1)).round(-1, PEDESTAL_FOOT + drum * 3, -1, 2, 3, drum % 2 ? C.lightGray : C.white, S);
    }
    const y = PEDESTAL_FOOT + drums * 3;
    m.step(6).round(-1.5, y, -1.5, 3, 1, C.gunmetal, S);
    m.step(7).round(-2, y + 1, -2, 4, 1, accent, S);
  });
}

/** Emblems stand on the display plate (y = 0) on a 1x1 post. */
function buildEmblem({ id, accentColor }: ExperienceItem) {
  return moc((m) => {
    m.step(8).round(-1, 0, -1, 2, 1, C.gunmetal, S).box(-0.5, 1, -0.5, 1, 2, 1, C.black, S);
    if (id === 'undb-software-house') {
      // VR headset: shell, dark visor with two lenses, side arms and head strap.
      m.step(9).box(-2, 3, -1, 4, 4, 1.6, accentColor, S).curve(-2, 7, -1, 4, 1, 1.6, accentColor, 'front');
      m.box(-1.8, 3.3, 0.6, 3.6, 3.4, 0.4, C.black, S);
      m.step(10);
      for (const x of [-0.85, 0.85]) m.disc(x, 5, 1.05, 1.15, 0.12, C.gunmetal).disc(x, 5, 1.13, 0.8, 0.1, C.transBlue, { finish: 'trans' });
      for (const x of [-2.4, 2]) m.box(x, 4, -2.4, 0.4, 2, 2.6, C.gunmetal, S);
      m.box(-2.4, 3.6, -2.8, 4.8, 2.8, 0.4, C.black, S);
    } else if (id === 'lasete') {
      // Security shield in stepped rows with a gold padlock.
      m.step(9).box(-1, 3, -0.5, 2, 1, 1, accentColor, S).box(-1.5, 4, -0.5, 3, 2, 1, accentColor, S);
      m.box(-2, 6, -0.5, 4, 3, 1, accentColor, S).box(-2, 9, -0.5, 4, 3, 1, accentColor);
      m.step(10).box(-1.4, 5, 0.5, 2.8, 6.2, 0.2, C.white, S);
      m.step(11).box(-0.9, 5.7, 0.7, 1.8, 2.6, 0.4, C.gold, { ...S, finish: 'metal' }).ring(0, 8.4, 0.88, 1, C.pearl, { finish: 'chrome', radius: 0.028 });
      m.disc(0, 7, 1.12, 0.45, 0.08, C.black);
    } else {
      // Game controller: body, grips, shoulder buttons, d-pad, sticks and face buttons.
      m.step(9).box(-1.5, 3, -0.5, 3, 4, 1, accentColor, S);
      for (const x of [-3, 1.5]) m.box(x, 1.5, -0.5, 1.5, 5.5, 1, accentColor, S).tile(x, 7, -0.5, 1.5, 1, C.gunmetal);
      m.step(10).box(-2.65, 5, 0.5, 1.3, 0.9, 0.22, C.black, S).box(-2.22, 5.9, 0.5, 0.44, 0.65, 0.22, C.black, S).box(-2.22, 4.35, 0.5, 0.44, 0.65, 0.22, C.black, S);
      for (const x of [-0.75, 0.75]) m.disc(x, 4.2, 0.6, 0.8, 0.2, C.gunmetal).disc(x, 4.2, 0.75, 0.55, 0.2, C.pearl);
      for (const [x, y, color] of [[2.2, 6.4, C.blue], [2.2, 4.4, C.green], [1.8, 5.4, C.white], [2.6, 5.4, C.red]] as const) m.disc(x, y, 0.58, 0.36, 0.18, color);
    }
  });
}

function JourneyEmblem({ experience }: { experience: ExperienceItem }) {
  const emblem = useRef<Group>(null);
  const turn = useRef(spring()).current;
  const state = useRef({ goal: 0 }).current;
  const { x, z, drums } = PEDESTALS[experience.id];
  const top = pedestalTop(drums);
  const { pedestal, pieces, lifts } = useMemo(() => {
    const parts = { pedestal: buildPedestal(drums, experience.accentColor), pieces: buildEmblem(experience) };
    return { ...parts, lifts: explodeLifts([volumesOf(parts.pedestal), volumesOf(parts.pieces, [0, top, 0])], 5, 2) };
  }, [drums, experience, top]);

  useMotionFrame((_, delta, reduced) => {
    if (!emblem.current || reduced) return;
    stepSpring(turn, state.goal, delta, 70, 10);
    emblem.current.rotation.y = turn.value;
  });

  return (
    <group position={[x * U, 0, z * U]}>
      <Lift by={lifts[0]}><Build pieces={pedestal} rigid /></Lift>
      <Lift by={lifts[1]}>
        {/* Hovering spins the emblem once on its display plate. */}
        <group
          ref={emblem}
          position-y={top * PLATE}
          onPointerOver={(event) => {
            event.stopPropagation();
            if (Math.abs(state.goal - turn.value) < 0.05) state.goal += Math.PI * 2;
          }}
        >
          <Build pieces={pieces} drop={0.6} rigid />
        </group>
      </Lift>
    </group>
  );
}

/** Turntable podium: its 6 x 5 studded plate puts three stud columns under each foot. */
const PODIUM = moc((m) => {
  m.step(1).round(-4, 0, -4, 8, 1, C.gunmetal, S);
  m.step(2).box(-3, 1, -2, 6, 1, 5, C.blue);
});
const FIGURE_LIFT = 6 * PLATE;

/** The pulled-apart diorama outgrows the fixed camera frame: ease it back so it stays in shot. */
const EXPLODED_SCALE = 0.86;

export function TimelineScene(props: ThreeElements['group']) {
  const clock = useAssemblyTime(4);
  const spread = useExplodeSpread();
  const diorama = useRef<Group>(null);
  const assembly = useMemo(() => ({ clock, delay: 0.1, spread }), [clock, spread]);

  useMotionFrame(() => {
    diorama.current?.scale.setScalar(1 - (1 - EXPLODED_SCALE) * spread());
  });

  return (
    <group {...props}>
      <group ref={diorama}>
        <group position-y={PLATE * 8 + 0.02}>
          <RoundBaseplate outerRadius={3.5} upperRadius={3.1} studRadius={2.9} lowerColor="#687483" />
          <AssemblyContext.Provider value={assembly}>
            <Desk />
            <ContactPlacard />
            {[[-1.5, 13.5], [1.5, 13.5], [4.5, 12.5]].map(([x, z]) => (
              <LegoLightFixture key={x} variant="stud" position={[x * U, 0, z * U]} />
            ))}
            {/* Dedicated flood for the waving minifig, aimed at face, torso and hand. */}
            <LegoLightFixture variant="flood" position={[9.5 * U, 0, 9.5 * U]} rotation-y={-0.9} scale={0.8} />
            <NightLight position={[1.65, 2.1, 1.95]} power={6.5} />
            <group position={[FIGURE_AT.x * U, 0, FIGURE_AT.z * U]} rotation-y={FIGURE_AT.turn}>
              <Build pieces={PODIUM} rigid />
              <Lift by={FIGURE_LIFT}>
                <Snap step={5} drop={1.2}>
                  <Nudge strength={0.6}>
                    {/* Soles flush with the plate and centred on its stud rows. */}
                    <ProceduralMinifig pose="waving" plantedFeet position={[0, 2 * PLATE - 0.005, 0.072]} scale={FIGURE_AT.scale} />
                  </Nudge>
                </Snap>
              </Lift>
            </group>
            {EXPERIENCES.filter(({ id }) => id in PEDESTALS).map((experience) => (
              <JourneyEmblem key={experience.id} experience={experience} />
            ))}
          </AssemblyContext.Provider>
        </group>
      </group>
    </group>
  );
}
