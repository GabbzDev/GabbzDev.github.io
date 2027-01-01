import { Text } from '@react-three/drei';
import { Suspense, useMemo, useRef } from 'react';
import { Color } from 'three';
import type { Group, Mesh, MeshPhysicalMaterial } from 'three';
import { STACK_LAYERS } from '../../data/stack';
import type { StackLayer } from '../../data/stack';
import { TRANSLATIONS } from '../../i18n/translations';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { AssemblyContext, Build, Lift, Snap } from '../kit/Build';
import { explodeLifts, useExplodeSpread, volumesOf } from '../kit/explode';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import { useNightBlend } from '../kit/useNightBlend';
import {
  keepShadowsFresh, snapPose, spring, stepDelay, stepSpring, useAssemblyTime, useMotionFrame,
} from '../motion/motion';
import type { AssemblyClock } from '../motion/motion';
import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { NightLight } from '../primitives/NightLight';
import { ProceduralMinifig } from '../primitives/ProceduralMinifig';

const LAYERS = [...STACK_LAYERS].sort((first, second) => second.orderFromTop - first.orderFromTop);
const S = { studs: false };
const LAYER_PLATES = 16;
const LAYER_HEIGHT = LAYER_PLATES * PLATE;
const BASE_PLATES = 4;
const TOWER_X = -4;
const FRONT = 8 * U;
/** Exploded rise of the first floor and the clear gap added between consecutive floors. */
const FIRST_LIFT = 0.35;
const FLOOR_LIFT = 0.62;

/** One 28 x 16 floor: recessed waist, running-bond walls, pinned corner columns, Technic flanks. */
function buildLayer(color: string) {
  return moc((m) => {
    m.box(-13, 0, -7, 26, 1, 14, C.black, S).box(-12, 1, -6, 24, 12, 12, C.black, S);
    for (let course = 0; course < 4; course++) {
      const y = 1 + course * 3;
      // Back wall in running bond, so the seams read as individual bricks.
      for (let x = -12 - (course % 2 ? 2 : 0); x < 12; x += 4) {
        const from = Math.max(-12, x);
        m.box(from, y, -8, Math.min(12, x + 4) - from, 3, 2, color, S);
      }
      // Corner columns, with a Technic pin on every other brick.
      for (const x of [-14, 12]) {
        for (const z of [-8, 6]) m.box(x, y, z, 2, 3, 2, color, S);
        if (course % 2) continue;
        for (const [z, face] of [[8.06, 8.14], [-8.06, -8.14]]) {
          m.disc(x + 1, y + 1.5, z, 0.9, 0.12, C.gunmetal).disc(x + 1, y + 1.5, face, 0.5, 0.12, C.lightGray, { finish: 'metal' });
        }
      }
      // Flanks: solid courses above and below an open bay.
      if (course === 0 || course === 3) {
        for (const x of [-14, 12]) for (const z of [-6, -2, 2]) m.box(x, y, z, 2, 3, 4, color, S);
      }
    }
    // Two perforated liftarms bridge each bay.
    for (const x of [-13.5, 12.5]) {
      for (const y of [4.5, 7]) m.beam(x, y, -6, 12, 'z', y > 5 ? C.lightGray : C.pearl, 'right');
    }
    // Sign face: one broad smooth panel framed by two thin rails.
    m.box(-12, 1, 6, 24, 12, 2, color, S);
    m.tile(-12, 1, 8, 24, 0.25, C.white, {}, 0.5).tile(-12, 12.5, 8, 24, 0.25, C.white, {}, 0.5);
    // Cap: dark shadow gap, then a studded rim around a tiled roof.
    m.box(-13, 13, -7, 26, 1, 14, C.gunmetal, S);
    for (let x = -14; x < 14; x += 4) m.box(x, 14, -8, 4, 2, 2, color).box(x, 14, 6, 4, 2, 2, color);
    for (const x of [-14, 12]) for (const z of [-6, -2, 2]) m.box(x, 14, z, 2, 2, 4, color);
    for (let x = -12; x < 12; x += 6) for (const z of [-6, 0]) m.tile(x, 14, z, 6, 6, color, {}, 2);
  });
}

/** Crown on the roof of the top floor: stepped plinth, corner lamps and a signal mast. */
const CROWN = moc((m) => {
  m.step(8).box(-4, 0, -4, 8, 1, 8, C.gunmetal).box(-3, 1, -3, 6, 1, 6, C.lightGray);
  m.step(9).tile(-2, 2, -2, 4, 4, C.white).round(-1, 3, -1, 2, 1, C.gunmetal, S);
  for (const x of [-4, 3]) for (const z of [-4, 3]) m.step(9).round(x, 1, z, 1, 1, C.transYellow, { finish: 'trans' });
  m.step(10).round(-0.5, 4, -0.5, 1, 3, C.red, S).round(-0.5, 7, -0.5, 1, 3, C.white, S);
  m.step(11).round(-0.5, 10, -0.5, 1, 3, C.red, S).dome(-0.4, 13, -0.4, 0.8, 2, C.transRed, { finish: 'trans' });
});

/** Site slab, 44 x 24 studs: studded kerb with reinforced corners around a paved apron. */
const GROUND = moc((m) => {
  m.box(-22, 0, -12, 44, 2, 24, C.gunmetal, S);
  m.step(1).box(-18, 2, -8, 36, 1, 17, C.darkGray, S);
  for (let x = -18; x < 18; x += 6) {
    for (let z = -8; z < 4; z += 6) m.tile(x, 3, z, 6, 6, (x / 6 + (z + 8) / 6) % 2 ? C.gray : C.darkGray);
    m.tile(x, 3, 4, 6, 5, C.gray);
  }
  // Hazard line in front of the tower.
  m.step(2).box(-18, 2, 9, 36, 1, 1, C.black, S);
  for (let x = -18; x < 18; x += 2) m.tile(x, 3, 9, 2, 1, x % 4 ? C.black : C.yellow);
  for (let x = -18; x < 18; x += 4) m.box(x, 2, 10, 4, 2, 2, C.lightGray).box(x, 2, -12, 4, 2, 4, C.lightGray);
  for (const x of [-22, 18]) {
    for (let z = -8; z < 8; z += 4) m.box(x, 2, z, 4, 2, 4, C.lightGray);
    for (const z of [-12, 8]) {
      m.step(3).box(x, 2, z, 4, 1, 4, C.black, S).tile(x, 3, z, 4, 4, C.yellow);
    }
  }
});

/** Deck height (top of its tiles) and turntable the minifig stands on. */
const DECK_Y = 32;
const FIGURE = { x: 16, scale: 0.65 };

/** Technic scaffold on the tower's right flank: x 12..20, z -5..5. */
const SCAFFOLD_FRAME = moc((m) => {
  for (const x of [12, 19]) {
    for (const z of [-5, 4]) {
      m.step(1).box(x === 12 ? 12 : 18, 4, z < 0 ? -5 : 3, 2, 1, 2, C.black, S);
      m.step(2).beam(x, 5, z, 10, 'y', C.yellow);
    }
  }
  // Ledgers pinned to the outer faces of the uprights (hole 0 sits at plate 6.25).
  const hole = (index: number) => 6.25 + index * 2.5;
  for (const row of [1, 5, 8]) {
    const y = hole(row) - 1.25;
    m.step(3).beam(12, y, 5, 8, 'x', C.gunmetal).beam(12, y, -6, 8, 'x', C.gunmetal);
    for (const x of [12.5, 19.5]) for (const z of [6.05, -6.05]) m.disc(x, hole(row), z, 0.5, 0.2, C.lightGray, { finish: 'metal' });
  }
  for (const row of [3, 7]) {
    const y = hole(row) - 1.25;
    m.step(4).beam(20, y, -5, 10, 'z', C.gunmetal, 'right').beam(11, y, -5, 10, 'z', C.gunmetal, 'right');
  }
  // Cross bracing behind the uprights and inside the outer flank.
  const steel = { finish: 'metal', radius: 0.026 } as const;
  m.step(5).bar([13, hole(1), -4.3], [19, hole(8), -4.3], C.lightGray, steel).bar([19, hole(1), -4.7], [13, hole(8), -4.7], C.lightGray, steel);
  m.bar([19.4, hole(1), 4], [19.4, hole(8), -4], C.lightGray, steel);
  // Ladder clipped to the front ledgers, reaching past the deck.
  for (const x of [14.5, 17.5]) {
    m.bar([x, 4, 6.7], [x, DECK_Y + 9, 6.7], C.yellow, { radius: 0.03 });
    for (const row of [1, 5, 8]) m.box(x - 0.25, hole(row) - 0.6, 6, 0.5, 1.2, 0.6, C.black, S);
  }
  for (let rung = 0; rung < 14; rung++) {
    m.bar([14.5, 6 + rung * 2.5, 6.7], [17.5, 6 + rung * 2.5, 6.7], C.lightGray, { finish: 'metal', radius: 0.018 });
  }
  // Materials parked between the feet.
  m.box(14, 4, -4, 4, 3, 3, C.nougat, S).tile(14, 7, -4, 4, 3, C.brown);
  m.step(6).round(14, 4, 0, 2, 5, C.blue).box(16, 4, 1, 2, 2, 1, C.red, S);
  m.ring(17, 6, 1.5, 0.9, C.lightGray, { finish: 'chrome', radius: 0.018 });
});

const SCAFFOLD_DECK = moc((m) => {
  m.step(6).box(12, DECK_Y - 2, -5, 8, 1, 10, C.gunmetal, S);
  m.step(7);
  for (const [z, depth] of [[-5, 4], [-1, 4], [3, 2]]) {
    m.tile(12, DECK_Y - 1, z, 4, depth, z === -1 ? C.gray : C.lightGray).tile(16, DECK_Y - 1, z, 4, depth, z === -1 ? C.lightGray : C.gray);
  }
  // Guard rail: posts, knee rail and hand rail on all sides, open only at the ladder.
  const posts: [number, number][] = [[12.4, -4.6], [19.6, -4.6], [12.4, 4.6], [19.6, 4.6], [14, 4.6], [18, 4.6]];
  m.step(8);
  for (const [x, z] of posts) {
    m.round(x - 0.3, DECK_Y, z - 0.3, 0.6, 0.8, C.black, S).bar([x, DECK_Y + 0.8, z], [x, DECK_Y + 9, z], C.yellow, { radius: 0.028 });
  }
  m.step(9);
  const rail = { radius: 0.024 };
  for (const y of [DECK_Y + 5, DECK_Y + 9]) {
    m.bar([12.4, y, -4.6], [19.6, y, -4.6], C.yellow, rail);
    for (const x of [12.4, 19.6]) m.bar([x, y, -4.6], [x, y, 4.6], C.yellow, rail);
    m.bar([12.4, y, 4.6], [14, y, 4.6], C.yellow, rail).bar([18, y, 4.6], [19.6, y, 4.6], C.yellow, rail);
  }
});

/** Turntable centred on the figure: its 4 x 2 studded plate matches the two feet exactly. */
const TURNTABLE = moc((m) => {
  m.step(9).round(-2.4, 0, -2.4, 4.8, 1, C.gunmetal, S);
  m.step(10).box(-2, 1, -1, 4, 1, 2, C.blue);
});

const SCAFFOLD_LIFTS = explodeLifts([
  volumesOf(SCAFFOLD_FRAME),
  volumesOf(SCAFFOLD_DECK),
  [[12.9, DECK_Y, -2.8, 19.1, DECK_Y + 28, 2.8]],
], 4, 2);
/** Sideways retreat of the whole scaffold in the exploded view (it stays over the slab). */
const SCAFFOLD_RETREAT = 0.2;

const HELD = moc((m) => { m.box(-0.5, 0, -0.5, 1, 1, 1, C.yellow); });

/** Share of its own colour that a theme-following floor emits at night. */
const NIGHT_GLOW = 0.5;

function LayerLabels({ layer }: { layer: StackLayer }) {
  const locale = usePortfolioStore((state) => state.locale);
  const localized = TRANSLATIONS[locale].step2.stackLayers[layer.id];
  // Yellow by day, orange by night: the accent floor takes dark ink in both, like `--on-accent` in the UI.
  const onAccent = layer.nightHex !== undefined;
  const ink = onAccent ? '#1c1505' : '#ffffff';

  return (
    <group position={[0, 0, FRONT + 0.012]}>
      <Text
        position-y={0.79}
        fontSize={0.33}
        fontWeight={700}
        outlineWidth={onAccent ? '1.5%' : 0.012}
        outlineColor={onAccent ? ink : '#0f172a'}
        outlineOpacity={onAccent ? 1 : 0.5}
        color={ink}
        anchorX="center"
        anchorY="middle"
        maxWidth={4.7}
        textAlign="center"
        sdfGlyphSize={128}
      >
        {localized.title}
        <meshBasicMaterial color={ink} toneMapped={false} />
      </Text>
      <Text
        position-y={0.37}
        fontSize={0.235}
        fontWeight={600}
        lineHeight={1.15}
        letterSpacing={0.015}
        outlineWidth={onAccent ? 0 : 0.009}
        outlineColor="#0f172a"
        outlineOpacity={0.5}
        color={ink}
        anchorX="center"
        anchorY="middle"
        maxWidth={4.7}
        textAlign="center"
        sdfGlyphSize={128}
      >
        {localized.items.join(' · ')}
        <meshBasicMaterial color={ink} toneMapped={false} />
      </Text>
    </group>
  );
}

function TowerLayer({ layer, index, clock }: { layer: StackLayer; index: number; clock: AssemblyClock }) {
  const group = useRef<Group>(null);
  const slide = useRef(spring()).current;
  const hovered = useRef(false);
  const pieces = useMemo(() => buildLayer(layer.hex), [layer.hex]);
  const bricks = useRef<Group>(null);
  const tones = useMemo(() => [new Color(layer.hex), new Color(layer.nightHex ?? layer.hex)], [layer]);
  const rest = BASE_PLATES * PLATE + index * LAYER_HEIGHT;

  useNightBlend((night) => {
    if (!layer.nightHex) return;
    bricks.current?.traverse((node) => {
      const material = (node as Mesh).material as MeshPhysicalMaterial | undefined;
      if (!material) return;
      // Marked on the first pass: only the bricks in the floor's own colour follow the theme.
      material.userData.themed ??= material.color.equals(tones[0]);
      if (!material.userData.themed) return;
      material.color.lerpColors(tones[0], tones[1], night);
      // The amber flood turns orange paint red; some of its own colour keeps the floor on the UI accent.
      material.emissive.copy(tones[1]);
      material.emissiveIntensity = NIGHT_GLOW * night;
    });
  });

  useMotionFrame((_, delta, reduced) => {
    const node = group.current;
    if (!node) return;
    // Hovering slides that floor out of the stack, like pulling a drawer.
    const moving = !reduced && stepSpring(slide, hovered.current ? 0.2 : 0, delta, 170, 16);
    const pose = snapPose(clock.current, stepDelay(index * 2 + 1), 1.3);
    if (moving || node.visible !== pose.visible || !pose.done) keepShadowsFresh();
    node.visible = pose.visible;
    node.position.set(TOWER_X * U, rest + pose.y, slide.value);
    node.rotation.z = pose.tilt * (index % 2 ? 0.025 : -0.02);
  });

  return (
    <group
      ref={group}
      position={[TOWER_X * U, rest, 0]}
      onPointerOver={(event) => { event.stopPropagation(); hovered.current = true; }}
      onPointerOut={() => { hovered.current = false; }}
    >
      <group ref={bricks}><Build pieces={pieces} rigid /></group>
      {index === LAYERS.length - 1 && <Build pieces={CROWN} rigid position-y={LAYER_HEIGHT} />}
      <Suspense fallback={null}>
        <LayerLabels layer={layer} />
      </Suspense>
    </group>
  );
}

/** Backs away from the tower while its own sub-assemblies rise. */
function Scaffold({ spread }: { spread: () => number }) {
  const group = useRef<Group>(null);
  useMotionFrame(() => {
    if (group.current) group.current.position.x = spread() * SCAFFOLD_RETREAT;
  });

  return (
    <group ref={group}>
      <Lift by={SCAFFOLD_LIFTS[0]}><Build pieces={SCAFFOLD_FRAME} rigid /></Lift>
      <Lift by={SCAFFOLD_LIFTS[1]}>
        <Build pieces={SCAFFOLD_DECK} rigid />
        <Snap step={9}>
          <LegoLightFixture variant="flood" position={[18.4 * U, DECK_Y * PLATE, 3.5 * U]} rotation-y={-0.5} scale={0.7} power={6} />
        </Snap>
      </Lift>
      <Lift by={SCAFFOLD_LIFTS[2]}>
        <group position={[FIGURE.x * U, DECK_Y * PLATE, 0]} rotation-y={0.1}>
          <Build pieces={TURNTABLE} rigid />
          <Snap step={11}>
            {/* Soles flush with the plate; the feet are centred on its studs. */}
            <ProceduralMinifig
              pose="standing"
              plantedFeet
              position={[0, 2 * PLATE - 0.005, -0.0185]}
              scale={FIGURE.scale}
              heldPiece={<Build pieces={HELD} rigid />}
            />
          </Snap>
        </group>
      </Lift>
    </group>
  );
}

export function StackTowerScene() {
  const clock = useAssemblyTime(2);
  const spread = useExplodeSpread();
  const assembly = useMemo(() => ({ clock, delay: 0, spread }), [clock, spread]);

  return (
    <AssemblyContext.Provider value={assembly}>
      <Build pieces={GROUND} rigid />
      <Scaffold spread={spread} />
      <Snap step={5}>
        <LegoLightFixture variant="flood" position={[-20 * U, BASE_PLATES * PLATE, 10 * U]} rotation-y={-2.4} />
      </Snap>
      <NightLight position={[-5.2, 3, 5.8]} power={60} distance={14} />
      {LAYERS.map((layer, index) => (
        <Lift key={layer.id} by={FIRST_LIFT + index * FLOOR_LIFT}>
          <TowerLayer layer={layer} index={index} clock={clock} />
        </Lift>
      ))}
    </AssemblyContext.Provider>
  );
}
