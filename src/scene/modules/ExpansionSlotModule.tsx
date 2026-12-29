import { useEffect, useMemo, useRef } from 'react';
import { BoxGeometry, EdgesGeometry } from 'three';
import type { Group, LineBasicMaterial } from 'three';
import { Build, Lift, Snap } from '../kit/Build';
import { explodeLifts, volumesOf } from '../kit/explode';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import { spring, stepSpring, useMotionFrame } from '../motion/motion';
import { CraneHead, CRANE_AT, HEAD_VOLUMES, MAST_LOWER, MAST_UPPER } from './ExpansionCrane';
import { useModuleMotion } from './ModuleShell';
import type { ModuleProps } from './moduleLayout';

const S = { studs: false };
/** Free 6 x 6 landing pad, its centre in studs. */
const PAD = { x: 1, z: 2 };
const PAD_TOP = 2;
const GHOST_PLATES = 6;

/** Building site (10 x 12 studs): foundation, hazard kerb, landing pad and staged parts. */
const SITE = moc((m) => {
  m.step(0).box(-5, 0, -6, 10, 1, 12, C.tan);
  m.step(1).box(-2, 1, -1, 6, 1, 6, C.lightGray);
  // Hazard kerb around the slab.
  for (let index = 0; index < 5; index++) {
    const color = index % 2 ? C.black : C.yellow;
    m.step(2).tile(-5 + index * 2, 1, 5, 2, 1, color).tile(-5 + index * 2, 1, -6, 2, 1, color);
    for (const x of [-5, 4]) m.tile(x, 1, -5 + index * 2, 1, 2, index % 2 ? C.yellow : C.black);
  }
  // Pallet with the next bricks, stacked and ready.
  m.step(3).box(1, 1, -5, 3, 0.4, 3, C.brown, S);
  for (const z of [-5, -3.8, -2.6]) m.box(1, 1.4, z, 3, 0.6, 0.6, C.nougat, S);
  m.step(4).box(1, 2, -5, 2, 3, 3, C.blue).box(3, 2, -5, 1, 3, 3, C.white);
  m.step(5).box(1, 5, -5, 2, 1, 2, C.red).slope(3, 5, -5, 1, 2, 2, C.green, 'right');
  // Cones guarding the free edge.
  for (const z of [0, 3]) {
    m.step(5).box(-4, 1, z, 1, 1, 1, C.black, S);
    m.step(6).cone(-4, 2, z, 1, 3, C.orange, S);
  }
});

/** Corner posts with lamps and the two safety rails strung between them. */
const FENCE = moc((m) => {
  for (const x of [-5, 4]) {
    for (const z of [-6, 5]) {
      m.step(4).box(x, 2, z, 1, 3, 1, C.yellow, S);
      m.step(5).box(x, 5, z, 1, 3, 1, C.black);
      m.step(6).dome(x + 0.2, 8, z + 0.2, 0.6, 1.4, C.transYellow, { finish: 'trans' });
    }
    for (const y of [4, 6.5]) m.step(7).bar([x + 0.5, y, -5], [x + 0.5, y, 5], y > 5 ? C.yellow : C.lightGray, { radius: 0.02 });
  }
});

/** Arrow pointing down at the free studs. */
const MARKER = moc((m) => {
  m.slope(-1, 0, -0.5, 1, 2, 1, C.yellow, 'left').slope(0, 0, -0.5, 1, 2, 1, C.yellow, 'right');
  m.box(-0.5, 2, -0.5, 1, 3, 1, C.yellow);
});

/** Dashed volume of the module that does not exist yet. */
function GhostSlot() {
  const motion = useModuleMotion();
  const outline = useRef<LineBasicMaterial>(null);
  const marker = useRef<Group>(null);
  const bounce = useRef(spring()).current;
  const state = useRef({ beat: -1 }).current;
  const edges = useMemo(() => {
    const box = new BoxGeometry(6 * U, GHOST_PLATES * PLATE, 6 * U);
    const geometry = new EdgesGeometry(box);
    box.dispose();
    return geometry;
  }, []);

  useEffect(() => () => edges.dispose(), [edges]);
  useMotionFrame((time, delta, reduced) => {
    const active = Math.max(motion.hover, motion.select);
    if (outline.current) outline.current.opacity = (0.4 + active * 0.5) * (1 - 0.6 * motion.dim);
    if (!marker.current || reduced) return;
    // The arrow taps the empty studs like someone testing where the next brick goes.
    const beat = Math.floor(time / (active > 0.5 ? 0.9 : 3));
    if (beat !== state.beat) {
      state.beat = beat;
      bounce.velocity -= 1;
    }
    stepSpring(bounce, 0, delta, 130, 9);
    marker.current.position.y = (PAD_TOP + 2) * PLATE + Math.max(-1.4 * PLATE, bounce.value);
  });

  return (
    <group position={[PAD.x * U, 0, PAD.z * U]}>
      <lineSegments geometry={edges} position-y={(PAD_TOP + GHOST_PLATES / 2) * PLATE + 0.004}>
        <lineBasicMaterial ref={outline} color="#8b94a3" transparent opacity={0.4} userData={{ noDim: true }} />
      </lineSegments>
      <group ref={marker} position-y={(PAD_TOP + 2) * PLATE}>
        <Build pieces={MARKER} rigid />
      </group>
    </group>
  );
}

const LIFTS = explodeLifts([
  [...volumesOf(SITE), [-2, PAD_TOP, -1, 4, PAD_TOP + 9, 5]],
  volumesOf(FENCE),
  volumesOf(MAST_LOWER, CRANE_AT),
  volumesOf(MAST_UPPER, CRANE_AT),
  HEAD_VOLUMES,
]);

export function ExpansionSlotModule(_: ModuleProps) {
  const [x, y, z] = CRANE_AT;
  return (
    <group>
      <Lift by={LIFTS[0]}>
        <Build pieces={SITE} rigid />
        <Snap step={9} drop={1.1}><GhostSlot /></Snap>
      </Lift>
      <Lift by={LIFTS[1]}><Build pieces={FENCE} rigid /></Lift>
      <group position={[x * U, y * PLATE, z * U]}>
        <Lift by={LIFTS[2]}><Build pieces={MAST_LOWER} rigid /></Lift>
        <Lift by={LIFTS[3]}><Build pieces={MAST_UPPER} rigid /></Lift>
        <Lift by={LIFTS[4]}><CraneHead /></Lift>
      </group>
    </group>
  );
}
