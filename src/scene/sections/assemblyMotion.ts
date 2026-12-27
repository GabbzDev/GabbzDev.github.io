import { useRef } from 'react';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { PortfolioStep } from '../../store/usePortfolioStore';
import { snapImpact, stepTime, useStopMotionFrame } from '../animation/stopMotion';

export function useAssemblyTime(step: PortfolioStep) {
  const time = useRef(0);
  const wasActive = useRef(false);
  useStopMotionFrame((_, delta, reduced) => {
    const { activeStep, isSceneReady, isPreloaderVisible } = usePortfolioStore.getState();
    const active = activeStep === step && (step !== 1 || (isSceneReady && !isPreloaderVisible));
    if (reduced) time.current = Infinity;
    else if (!active || !wasActive.current || delta === 0 || !Number.isFinite(time.current)) time.current = 0;
    else time.current += delta;
    wasActive.current = active;
  }, -0.5);
  return time;
}

export function snapOffset(time: number, delay: number, drop: number, duration: number, bounce: number) {
  return snapImpact(stepTime(time), delay, drop, duration, bounce);
}
