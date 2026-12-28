import { useEffect, useMemo, useRef } from 'react';
import { BoxGeometry, EdgesGeometry } from 'three';
import type { Group, LineBasicMaterial } from 'three';
import { Build, explodeLift, Lift, Snap } from '../kit/Build';
import { C } from '../kit/palette';
import { moc, PLATE, U } from '../kit/pieces';
import { spring, stepSpring, useMotionFrame } from '../motion/motion';
import { ExpansionCrane } from './ExpansionCrane';
import { useModuleMotion } from './ModuleShell';
import { getModuleLayout } from './moduleLayout';
import type { ModuleProps } from './moduleLayout';

const GHOST_HEIGHT = 16 * PLATE;

/** Building site: an open foundation waiting for the next module, with staged parts. */
const SITE = moc((m) => {
  // Foundation frame around an exposed stud field.
  // Ground band: foundation, frame, hazard stripes and the pallet of waiting parts.
  m.hold(1).step(0).box(-4, 0, -4, 8, 1, 8, C.darkTan);
  m.step(1).tile(-4, 1, -4, 8, 1, C.black).tile(-4, 1, 3, 8, 1, C.black);
  m.tile(-4, 1, -3, 1, 6, C.black).tile(3, 1, -3, 1, 6, C.black);
  // Hazard stripes on the frame.
  m.step(2);
  for (let index = 0; index < 4; index++) {
    m.tile(-4 + index * 2, 2, -4, 1, 1, C.yellow).tile(-3 + index * 2, 2, 3, 1, 1, C.yellow);
  }
  // Corner stakes with lamps: one band up, clear of the frame.
  m.hold(4).step(3);
  for (const x of [-4.4, 3.8]) {
    for (const z of [-4.4, 3.8]) {
      m.box(x, 0, z, 0.6, 7, 0.6, C.yellow, { studs: false }).box(x - 0.05, 7, z - 0.05, 0.7, 0.6, 0.7, C.black, { studs: false });
      m.dome(x + 0.05, 7.6, z + 0.05, 0.5, 1, C.transYellow, { finish: 'trans' });
    }
  }
  // Palette of waiting parts in front: stays at ground level.
  m.hold(1).step(4).box(-4, 0, 4.6, 3, 1, 2, C.brown, { studs: false });
  m.step(5).box(-4, 1, 4.6, 2, 3, 1, C.blue).box(-2, 1, 4.6, 1, 3, 2, C.lightGray);
  m.step(6).box(-4, 4, 4.6, 2, 1, 1, C.red).slope(-4, 1, 5.7, 2, 3, 1, C.green, 'front');
  m.step(7).round(1, 0, 5, 1, 3, C.orange).tile(2.2, 0, 5.4, 2, 1, C.yellow).box(2.6, 0, 4.4, 1, 1, 1, C.azure);
  // Traffic cone.
  m.step(8).box(0, 0, 4.6, 0.9, 0.6, 0.9, C.black, { studs: false }).cone(0.05, 0.6, 4.65, 0.8, 3, C.orange, { studs: false });
});

const MARKER = moc((m) => {
  m.slope(-1, 0, -0.4, 1, 3, 0.8, C.yellow, 'left').slope(0, 0, -0.4, 1, 3, 0.8, C.yellow, 'right');
  m.box(-0.45, 3, -0.4, 0.9, 4, 0.8, C.yellow);
});

/** Dashed volume of the module that does not exist yet. */
function GhostSlot() {
  const motion = useModuleMotion();
  const outline = useRef<LineBasicMaterial>(null);
  const marker = useRef<Group>(null);
  const bounce = useRef(spring()).current;
  const state = useRef({ beat: -1 }).current;
  const edges = useMemo(() => {
    const box = new BoxGeometry(6 * U, GHOST_HEIGHT, 6 * U);
    const geometry = new EdgesGeometry(box);
    box.dispose();
    return geometry;
  }, []);

  useEffect(() => () => edges.dispose(), [edges]);
  useMotionFrame((time, delta, reduced) => {
    const active = Math.max(motion.hover, motion.select);
    if (outline.current) outline.current.opacity = (0.28 + active * 0.55) * (1 - 0.6 * motion.dim);
    if (!marker.current || reduced) return;
    // The arrow taps the empty studs like someone testing where the next brick goes.
    const beat = Math.floor(time / (active > 0.5 ? 0.9 : 3));
    if (beat !== state.beat) {
      state.beat = beat;
      bounce.velocity -= 1.6;
    }
    stepSpring(bounce, 0, delta, 130, 9);
    marker.current.position.y = 7 * PLATE + Math.max(-4 * PLATE, bounce.value);
  });

  return (
    <group>
      <lineSegments geometry={edges} position-y={GHOST_HEIGHT / 2 + 2 * PLATE}>
        <lineBasicMaterial ref={outline} color="#8b94a3" transparent opacity={0.3} userData={{ noDim: true }} />
      </lineSegments>
      <group ref={marker} position-y={7 * PLATE}>
        <Build pieces={MARKER} />
      </group>
    </group>
  );
}

export function ExpansionSlotModule({ project }: ModuleProps) {
  return (
    <group position-y={getModuleLayout(project.id).bottomY}>
      <Build pieces={SITE} />
      <Snap step={9} drop={1.1} lift={explodeLift(SITE, 8.6)}>
        <GhostSlot />
      </Snap>
      <Lift by={explodeLift(SITE, 4)}>
        <ExpansionCrane position={[-0.55, 0, -1.25]} />
      </Lift>
    </group>
  );
}
