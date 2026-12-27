import { useFrame } from '@react-three/fiber';
import { createContext, useContext, useRef } from 'react';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { PortfolioStep } from '../../store/usePortfolioStore';

export const STOP_MOTION_FPS = 8;
export const STOP_MOTION_STEP = 1 / STOP_MOTION_FPS;

export function stepTime(time: number, fps = STOP_MOTION_FPS): number {
  return Math.floor(time * fps) / fps;
}

export function snapImpact(time: number, delay: number, drop: number, duration: number, rebound: number) {
  const impact = Math.ceil((delay + duration) * STOP_MOTION_FPS) * STOP_MOTION_STEP;
  if (time < impact) {
    const progress = Math.max(0, (time - delay) / (impact - delay));
    return drop * (1 - progress) ** 1.5;
  }
  // Hold one small rebound pose, then lock into the studs.
  return time < impact + STOP_MOTION_STEP ? rebound * 0.38 : 0;
}

export const AnimationStepContext = createContext<PortfolioStep | null>(null);
let motionPreference: MediaQueryList | undefined;

export function prefersReducedMotion() {
  return (motionPreference ??= window.matchMedia('(prefers-reduced-motion: reduce)')).matches;
}

export function useStopMotionFrame(
  update: (time: number, delta: number, reduced: boolean) => void,
  priority = 0,
) {
  const section = useContext(AnimationStepContext);
  const previous = useRef(-1);

  useFrame(({ clock }) => {
    if (section !== null && section !== usePortfolioStore.getState().activeStep) {
      previous.current = -1;
      return;
    }
    const time = stepTime(clock.elapsedTime);
    if (time === previous.current) return;
    const elapsed = previous.current < 0 ? 0 : time - previous.current;
    previous.current = time;
    update(time, elapsed, prefersReducedMotion());
  }, priority);
}
