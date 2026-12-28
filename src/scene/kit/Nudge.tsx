import type { ThreeElements } from '@react-three/fiber';
import { useRef } from 'react';
import type { ReactNode } from 'react';
import type { Group } from 'three';
import { keepShadowsFresh, prefersReducedMotion, spring, stepSpring, useMotionFrame } from '../motion/motion';

/** A loose object that hops and re-seats when the cursor touches it. */
export function Nudge({ children, strength = 1, ...groupProps }: ThreeElements['group'] & {
  strength?: number;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);
  const lift = useRef(spring()).current;
  const lean = useRef(spring()).current;

  useMotionFrame((_, delta) => {
    if (!group.current) return;
    const lifting = stepSpring(lift, 0, delta, 210, 11);
    const leaning = stepSpring(lean, 0, delta, 160, 9);
    if (!lifting && !leaning) return;
    keepShadowsFresh();
    // Never sinks far into the surface it rests on.
    group.current.position.y = Math.max(-0.012, lift.value);
    group.current.rotation.z = lean.value;
  });

  return (
    <group {...groupProps}>
      <group
        ref={group}
        onPointerOver={(event) => {
          event.stopPropagation();
          if (prefersReducedMotion() || Math.abs(lift.velocity) > 0.1) return;
          lift.velocity += 1.1 * strength;
          lean.velocity += (event.point.x > 0 ? -0.9 : 0.9) * strength;
        }}
      >
        {children}
      </group>
    </group>
  );
}
