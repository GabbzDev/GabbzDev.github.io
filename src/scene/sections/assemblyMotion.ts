import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { PortfolioStep } from '../../store/usePortfolioStore';

export function useAssemblyTime(step: PortfolioStep) {
  const time = useRef(0);
  const wasActive = useRef(false);
  useFrame((_, delta) => {
    const { activeStep, isSceneReady, isPreloaderVisible } = usePortfolioStore.getState();
    const active = activeStep === step && (step !== 1 || (isSceneReady && !isPreloaderVisible));
    if (active) time.current = wasActive.current ? time.current + delta : 0;
    wasActive.current = active;
  }, -0.5);
  return time;
}

export function snapOffset(time: number, delay: number, drop: number, duration: number, bounce: number) {
  const elapsed = Math.max(0, time - delay);
  if (elapsed < duration) return drop * (1 - (elapsed / duration) ** 2);
  const impact = elapsed - duration;
  return impact < 0.65 ? bounce * Math.exp(-8 * impact) * Math.abs(Math.sin(19 * impact)) : 0;
}
