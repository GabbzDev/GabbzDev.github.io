import { Text } from '@react-three/drei';
import { Suspense, useMemo, useRef } from 'react';
import type { Group } from 'three';
import { STACK_LAYERS } from '../../data/stack';
import type { StackLayer } from '../../data/stack';
import { TRANSLATIONS } from '../../i18n/translations';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { AssemblyContext, Build, Snap } from '../kit/Build';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import {
  keepShadowsFresh, snapPose, spring, stepDelay, stepSpring, useAssemblyTime, useMotionFrame,
} from '../motion/motion';
import type { AssemblyClock } from '../motion/motion';
import { LegoLightFixture } from '../primitives/LegoLightFixture';
import { ProceduralMinifig } from '../primitives/ProceduralMinifig';

const LAYERS = [...STACK_LAYERS].sort((first, second) => second.orderFromTop - first.orderFromTop);
const LAYER_PLATES = 16;
const LAYER_HEIGHT = LAYER_PLATES * PLATE;
const BASE_HEIGHT = 4 * PLATE;
const TOWER_X = -0.8;
const FRONT = 8 * U;

/** One 28 x 16 floor of the tower: recessed waist, banded sides, proud corner columns, sign face. */
function buildLayer(color: string) {
  return moc((m) => {
    m.box(-13.4, 0, -7.4, 26.8, 1, 14.8, C.black, { studs: false });
    // Back wall and sides in running bond, so the seams read as individual bricks.
    for (let course = 0; course < 4; course++) {
      const y = 1 + course * 3;
      const shift = course % 2 ? 2 : 0;
      for (let x = -12 - shift; x < 12; x += 4) {
        const from = Math.max(-12, x);
        const width = Math.min(12, x + 4) - from;
        if (width > 0) m.box(from, y, -8, width, 3, 2, color, { studs: false });
      }
      for (const x of [-13.5, 11.5]) {
        if (course === 1 || course === 2) continue;
        m.box(x, y, -6, 2, 3, course % 2 ? 7 : 5, color, { studs: false });
        m.box(x, y, course % 2 ? 1 : -1, 2, 3, course % 2 ? 5 : 7, color, { studs: false });
      }
    }
    // Vent bays in the sides.
    for (const x of [-13, 12]) {
      m.box(x, 4, -6, 1, 6, 12, C.black, { studs: false });
      for (let slat = 0; slat < 8; slat++) m.box(x < 0 ? x - 0.5 : x + 0.5, 4.4, -5.4 + slat * 1.45, 1, 5.2, 0.6, C.pearl, { finish: 'metal', studs: false });
    }
    // Sign face: one broad smooth panel framed by two thin rails.
    m.box(-12, 1, 6, 24, 12, 2, color, { studs: false });
    m.tile(-11.6, 1.2, 8, 23.2, 0.25, C.white, {}, 0.5).tile(-11.6, 12.3, 8, 23.2, 0.25, C.white, {}, 0.5);
    for (const x of [-14, 12]) {
      for (const z of [-8, 6.3]) {
        m.box(x, 1, z, 2, 6, 2, color, { studs: false }).box(x, 7, z, 2, 6, 2, color, { studs: false });
      }
      m.disc(x + 1, 10, 8.45, 1, 0.25, C.lightGray, { finish: 'metal' }).disc(x + 1, 4, 8.45, 1, 0.25, C.lightGray, { finish: 'metal' });
    }
    // Cap: dark shadow gap, rim plate with studs, tiled centre.
    m.box(-13.6, 13, -7.6, 27.2, 1, 15.6, C.gunmetal, { studs: false });
    m.box(-14, 14, -8, 28, 2, 2, color).box(-14, 14, 6.3, 28, 2, 2, color);
    m.box(-14, 14, -6, 2, 2, 12.3, color).box(12, 14, -6, 2, 2, 12.3, color);
    for (let x = -12; x < 12; x += 6) {
      m.tile(x, 14, -6, 6, 6, color, {}, 2).tile(x, 14, 0, 6, 6.3, color, {}, 2);
    }
  });
}

const GROUND = moc((m) => {
  m.box(-22, 0, -12, 44, 2, 24, C.darkGray, { studs: false });
  m.step(1);
  // Studded border around a paved apron.
  m.box(-22, 2, -12, 44, 2, 2, C.lightGray).box(-22, 2, -10, 3, 2, 20, C.lightGray).box(19, 2, -10, 3, 2, 20, C.lightGray);
  for (let x = -22; x < 22; x += 4) m.tile(x, 2, 10, 4, 2, (x + 22) % 8 ? C.gray : C.lightGray, {}, 2);
  m.box(-19, 2, -10, 38, 2, 20, C.gray, { studs: false });
  for (let x = -18; x < 14; x += 2) m.tile(x, 3.6, 8.6, 1, 1, C.yellow, {}, 0.6);
});

/** Service scaffold, in studs around x = 16 (the tower's right flank). */
const SCAFFOLD = moc((m) => {
  const xs = [13.6, 17.6];
  const zs = [-4.5, 3.5];
  for (let section = 0; section < 3; section++) {
    const y = 4 + section * 8;
    const frame = m.step(1 + section);
    for (const x of xs) {
      for (const z of zs) {
        frame.box(x - 0.3, y, z - 0.3, 0.6, 7.6, 0.6, C.pearl, { finish: 'metal', studs: false });
        frame.box(x - 0.45, y + 7.4, z - 0.45, 0.9, 0.6, 0.9, C.yellow, { studs: false });
      }
      const flip = section % 2 ? 1 : -1;
      frame.bar([x, y, -0.5 - 4 * flip], [x, y + 7.6, -0.5 + 4 * flip], C.gunmetal, { radius: 0.02 });
    }
    for (const z of zs) frame.bar([xs[0], y + 7.7, z], [xs[1], y + 7.7, z], C.gunmetal, { radius: 0.03 });
  }
  // Deck, toe boards and guard rail.
  m.step(4).box(12.6, 28, -5.5, 6, 2, 10, C.gunmetal, { studs: false });
  m.step(5).box(12.6, 30, -5.5, 6, 2, 10, C.lightGray);
  m.step(6);
  for (const x of [13, 18.2]) {
    for (const z of [-5.2, -0.5]) m.box(x, 32, z, 0.4, 8, 0.4, C.yellow, { studs: false });
    m.bar([x + 0.2, 40, -5], [x + 0.2, 40, -0.3], C.yellow, { radius: 0.024 });
  }
  // Ladder.
  m.step(3);
  for (const x of [14.4, 17]) m.bar([x, 4, 5.4], [x, 32, 5.4], C.yellow, { radius: 0.025 });
  for (let rung = 0; rung < 11; rung++) m.bar([14.4, 6 + rung * 2.4, 5.4], [17, 6 + rung * 2.4, 5.4], C.lightGray, { finish: 'metal', radius: 0.016 });
  // Crates and a barrel at the foot.
  m.step(5).box(14, 4, -3, 3, 4, 3, C.nougat, { studs: false }).tile(14, 8, -3, 3, 3, C.brown);
  m.step(6).round(14.6, 4, 0.5, 2, 5, C.blue);
});

const HELD = moc((m) => { m.box(-0.5, 0, -0.5, 1, 1, 1, C.yellow); });

function LayerLabels({ layer }: { layer: StackLayer }) {
  const locale = usePortfolioStore((state) => state.locale);
  const theme = usePortfolioStore((state) => state.theme);
  const localized = TRANSLATIONS[locale].step2.stackLayers[layer.id];
  const isLightYellow = layer.id === 'languages' && theme === 'light';
  const ink = isLightYellow ? '#1c1505' : '#ffffff';
  const technologies = localized.items.join(' · ');

  return (
    <group position={[0, 0, FRONT + 0.012]}>
      <Text
        position-y={0.77}
        fontSize={0.29}
        fontWeight={700}
        outlineWidth={isLightYellow ? '1.5%' : 0.012}
        outlineColor={isLightYellow ? ink : '#0f172a'}
        outlineOpacity={isLightYellow ? 1 : 0.38}
        color={ink}
        anchorX="center"
        anchorY="middle"
        maxWidth={4.3}
        textAlign="center"
        sdfGlyphSize={128}
      >
        {localized.title}
        <meshBasicMaterial color={ink} toneMapped={false} />
      </Text>
      <Text
        position-y={0.38}
        fontSize={0.2}
        fontWeight={600}
        lineHeight={1.15}
        letterSpacing={0.015}
        outlineWidth={isLightYellow ? 0 : 0.009}
        outlineColor="#0f172a"
        outlineOpacity={0.38}
        color={ink}
        anchorX="center"
        anchorY="middle"
        maxWidth={4.3}
        textAlign="center"
        sdfGlyphSize={128}
      >
        {technologies}
        <meshBasicMaterial color={ink} toneMapped={false} />
      </Text>
    </group>
  );
}

function TowerLayer({ layer, index, clock }: { layer: StackLayer; index: number; clock: AssemblyClock }) {
  const group = useRef<Group>(null);
  const apart = useRef(spring()).current;
  const slide = useRef(spring()).current;
  const hovered = useRef(false);
  const pieces = useMemo(() => buildLayer(layer.hex), [layer.hex]);
  const rest = BASE_HEIGHT + index * LAYER_HEIGHT;

  useMotionFrame((_, delta, reduced) => {
    const node = group.current;
    if (!node) return;
    const target = usePortfolioStore.getState().isExploded ? 1 : 0;
    let moving = false;
    if (reduced) apart.value = target;
    else {
      moving = stepSpring(apart, target, delta, 130, 15);
      // Hovering slides that floor out of the stack, like pulling a drawer.
      moving = stepSpring(slide, hovered.current ? 0.2 : 0, delta, 170, 16) || moving;
    }
    const pose = snapPose(clock.current, stepDelay(index * 2 + 1), 1.3);
    if (moving || node.visible !== pose.visible || !pose.done) keepShadowsFresh();
    node.visible = pose.visible;
    node.position.set(TOWER_X, rest + apart.value * index * 0.68 + pose.y, slide.value);
    node.rotation.z = pose.tilt * (index % 2 ? 0.025 : -0.02);
  });

  return (
    <group
      ref={group}
      position={[TOWER_X, rest, 0]}
      onPointerOver={(event) => { event.stopPropagation(); hovered.current = true; }}
      onPointerOut={() => { hovered.current = false; }}
    >
      <Build pieces={pieces} />
      <Suspense fallback={null}>
        <LayerLabels layer={layer} />
      </Suspense>
    </group>
  );
}

export function StackTowerScene() {
  const clock = useAssemblyTime(2);
  const assembly = useMemo(() => ({ clock, delay: 0 }), [clock]);

  return (
    <AssemblyContext.Provider value={assembly}>
      <Build pieces={GROUND} spreadGap={0} />
      <Build pieces={SCAFFOLD} />
      <Snap step={7}>
        <ProceduralMinifig
          pose="standing"
          position={[3.1, 32 * PLATE, -0.2]}
          rotation-y={-0.42}
          scale={0.72}
          heldPiece={<Build pieces={HELD} />}
        />
        <LegoLightFixture variant="flood" position={[3.55, 32 * PLATE, 0.66]} power={12} />
      </Snap>
      <LegoLightFixture variant="flood" position={[-3.95, BASE_HEIGHT, 1.74]} rotation-y={2.8} power={17} />
      {LAYERS.map((layer, index) => (
        <TowerLayer key={layer.id} layer={layer} index={index} clock={clock} />
      ))}
    </AssemblyContext.Provider>
  );
}
