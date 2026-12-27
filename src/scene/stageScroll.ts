import { MathUtils } from 'three';
import type { PortfolioState } from '../store/usePortfolioStore';

export function getStageExitBlend(state: PortfolioState) {
  if (state.activeStep === 4 || (state.activeStep === 3 && state.selectedProjectId !== null)) return 0;
  const progress = 'stepProgress' in state && typeof state.stepProgress === 'number'
    ? state.stepProgress
    : state.scrollProgress * 4 - (state.activeStep - 1);

  return MathUtils.smoothstep(progress, 0.8, 1);
}
