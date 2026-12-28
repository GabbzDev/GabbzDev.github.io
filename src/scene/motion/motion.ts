import { useFrame } from '@react-three/fiber';
import { createContext, useContext, useRef } from 'react';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { PortfolioStep } from '../../store/usePortfolioStore';

export const AnimationStepContext = createContext<PortfolioStep | null>(null);
let motionPreference: MediaQueryList | undefined;

export function prefersReducedMotion() {
  return (motionPreference ??= window.matchMedia('(prefers-reduced-motion: reduce)')).matches;
}

/** Frame stamp of the last visible movement; the stage refreshes shadows while it is recent. */
export const shadowActivity = { until: 0 };

export function keepShadowsFresh(seconds = 0.1) {
  shadowActivity.until = Math.max(shadowActivity.until, performance.now() + seconds * 1000);
}

/** `useFrame` that sleeps while its section is hidden. `delta` is clamped to keep springs stable. */
export function useMotionFrame(
  update: (time: number, delta: number, reduced: boolean) => void,
  priority = 0,
) {
  const section = useContext(AnimationStepContext);
  useFrame(({ clock }, delta) => {
    if (section !== null && section !== usePortfolioStore.getState().activeStep) return;
    update(clock.elapsedTime, Math.min(delta, 0.05), prefersReducedMotion());
  }, priority);
}

export interface Spring {
  value: number;
  velocity: number;
}

export const spring = (value = 0): Spring => ({ value, velocity: 0 });

/** Semi-implicit damped spring. Returns true while the spring is still moving. */
export function stepSpring(state: Spring, goal: number, delta: number, stiffness = 180, damping = 18) {
  if (state.value === goal && state.velocity === 0) return false;
  const steps = Math.max(1, Math.ceil(delta * 120));
  const dt = delta / steps;
  for (let index = 0; index < steps; index++) {
    state.velocity += (stiffness * (goal - state.value) - damping * state.velocity) * dt;
    state.value += state.velocity * dt;
  }
  if (Math.abs(goal - state.value) < 0.0008 && Math.abs(state.velocity) < 0.006) {
    state.value = goal;
    state.velocity = 0;
  }
  return true;
}

export const FALL_TIME = 0.26;
const SETTLE_TIME = 0.34;

/**
 * Press-fit arrival: the part accelerates down, bites into the studs (a short dip below
 * rest), springs back once and locks. `tilt` (-1..1) is the crooked entry that gets squared up.
 */
export function snapPose(time: number, delay: number, drop: number) {
  const local = time - delay;
  if (local <= 0) return { visible: false, y: drop, tilt: 1, done: false };
  if (local < FALL_TIME) {
    const p = local / FALL_TIME;
    return { visible: true, y: drop * (1 - p * p * p), tilt: 1 - p * p, done: false };
  }
  const after = local - FALL_TIME;
  if (after >= SETTLE_TIME) return { visible: true, y: 0, tilt: 0, done: true };
  const decay = Math.exp(-after * 14) * (1 - after / SETTLE_TIME);
  return {
    visible: true,
    y: -Math.sin(after * 34) * 0.038 * decay,
    tilt: -Math.sin(after * 34) * 0.12 * decay,
    done: false,
  };
}

/** Uneven, hand-built cadence: quick runs of clicks separated by short pauses between layers. */
const RHYTHM = [0.17, 0.12, 0.21, 0.09, 0.08, 0.19, 0.11, 0.07, 0.16, 0.1, 0.23];

export function stepDelay(step: number) {
  let delay = 0;
  for (let index = 0; index < step; index++) delay += RHYTHM[index % RHYTHM.length];
  return delay;
}

/** Seconds since the given section became visible; `Infinity` when motion is reduced. */
export function useAssemblyTime(step: PortfolioStep) {
  const time = useRef(0);
  const wasActive = useRef(false);
  useFrame((_, delta) => {
    const { activeStep, isSceneReady, isPreloaderVisible } = usePortfolioStore.getState();
    const active = activeStep === step && (step !== 1 || (isSceneReady && !isPreloaderVisible));
    if (prefersReducedMotion()) time.current = Infinity;
    else if (!active || !wasActive.current || !Number.isFinite(time.current)) time.current = 0;
    else time.current += Math.min(delta, 0.05);
    wasActive.current = active;
  }, -0.5);
  return time;
}

export type AssemblyClock = ReturnType<typeof useAssemblyTime>;
