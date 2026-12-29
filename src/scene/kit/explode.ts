import { useCallback, useRef } from 'react';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { spring, stepSpring, useMotionFrame } from '../motion/motion';
import { PLATE, STUD_PLATES, U } from './pieces';
import type { Piece } from './pieces';

/** Axis-aligned space taken by a part: min corner then max corner; x/z in studs, y in plates. */
export type Volume = [number, number, number, number, number, number];

function pieceVolume({ shape, at: [x, y, z], size: [w, h, d], studs, radius = 0.016 }: Piece): Volume {
  if (shape === 'bar') {
    const r = radius / U;
    const ry = radius / PLATE;
    return [
      Math.min(x, w) - r, Math.min(y, h) - ry, Math.min(z, d) - r,
      Math.max(x, w) + r, Math.max(y, h) + ry, Math.max(z, d) + r,
    ];
  }
  if (shape === 'ring' || shape === 'disc') {
    const half = w / 2;
    const depth = shape === 'ring' ? radius / U : d / 2;
    return [x - half, y - half * STUD_PLATES, z - depth, x + half, y + half * STUD_PLATES, z + depth];
  }
  return [x, y, z, x + w, y + h + (studs ? 0.55 : 0), z + d];
}

export function volumesOf(pieces: Piece[], offset: [number, number, number] = [0, 0, 0]): Volume[] {
  const [x, y, z] = offset;
  return pieces.map((piece) => {
    const [x0, y0, z0, x1, y1, z1] = pieceVolume(piece);
    return [x0 + x, y0 + y, z0 + z, x1 + x, y1 + y, z1 + z];
  });
}

const EDGE = 0.05;
const overlapsInPlan = (a: Volume, b: Volume) => (
  a[0] < b[3] - EDGE && b[0] < a[3] - EDGE && a[2] < b[5] - EDGE && b[2] < a[5] - EDGE
);

/**
 * Rise (world units) of every sub-assembly in the exploded view, listed bottom to top. Each one
 * climbs at least `gap` plates more than the previous one and clears, by the same gap, every
 * lower part it stands over. Travel is purely vertical, so parts can never cross each other.
 */
export function explodeLifts(parts: Volume[][], gap = 5, first = 0) {
  const lifts: number[] = [];
  parts.forEach((part, index) => {
    let lift = index ? lifts[index - 1] + gap : first;
    for (let below = 0; below < index; below++) {
      for (const lower of parts[below]) {
        for (const upper of part) {
          if (overlapsInPlan(lower, upper)) lift = Math.max(lift, lifts[below] + lower[4] - upper[1] + gap);
        }
      }
    }
    lifts.push(lift);
  });
  return lifts.map((plates) => plates * PLATE);
}

/** Spring-driven 0..1 exploded amount for scenes that are not driven by a module shell. */
export function useExplodeSpread() {
  const apart = useRef(spring()).current;
  useMotionFrame((_, delta, reduced) => {
    const goal = usePortfolioStore.getState().isExploded ? 1 : 0;
    if (reduced) {
      apart.value = goal;
      apart.velocity = 0;
    } else stepSpring(apart, goal, delta, 120, 17);
  }, -0.25);
  return useCallback(() => apart.value, [apart]);
}
