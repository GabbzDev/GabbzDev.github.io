import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { MathUtils } from 'three';
import { usePortfolioStore } from '../../store/usePortfolioStore';

/** Reports 0 (day) to 1 (night) at the pace of the studio lights, and only while the value changes. */
export function useNightBlend(apply: (night: number) => void) {
  const blend = useRef<number | null>(null);

  useFrame((_, delta) => {
    const target = usePortfolioStore.getState().theme === 'dark' ? 1 : 0;
    if (blend.current === target) return;
    // The first frame starts on the saved theme instead of fading into it.
    const next = blend.current === null ? target : MathUtils.damp(blend.current, target, 10, delta);
    blend.current = Math.abs(next - target) < 0.001 ? target : next;
    apply(blend.current);
  });
}
