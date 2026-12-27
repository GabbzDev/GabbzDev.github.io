import { create } from 'zustand';

export type PortfolioStep = 1 | 2 | 3 | 4;
export const PORTFOLIO_STEPS = [1, 2, 3, 4] as const;

export interface PortfolioState {
  scrollProgress: number;
  activeStep: PortfolioStep;
  selectedProjectId: string | null;
  lastSelectedProjectId: string | null;
  hoveredProjectId: string | null;
  isExploded: boolean;
  isOrbitEnabled: boolean;
  cameraResetTick: number;

  setScrollProgress: (progress: number) => void;
  selectProject: (projectId: string | null) => void;
  setHoveredProject: (projectId: string | null) => void;
  setExploded: (exploded: boolean) => void;
  toggleExploded: () => void;
  setOrbitEnabled: (enabled: boolean) => void;
  toggleOrbitEnabled: () => void;
  triggerCameraReset: () => void;
  resetView: () => void;
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

export const usePortfolioStore = create<PortfolioState>((set) => ({
  scrollProgress: 0,
  activeStep: 1,
  selectedProjectId: null,
  lastSelectedProjectId: null,
  hoveredProjectId: null,
  isExploded: false,
  isOrbitEnabled: false,
  cameraResetTick: 0,

  setScrollProgress: (progress) => {
    const scrollProgress = clamp01(progress);
    const index = Math.min(PORTFOLIO_STEPS.length - 1, Math.floor(scrollProgress * PORTFOLIO_STEPS.length));
    set({ scrollProgress, activeStep: PORTFOLIO_STEPS[index] });
  },

  selectProject: (projectId) =>
    set((state) => ({
      selectedProjectId: projectId,
      lastSelectedProjectId: projectId ?? state.lastSelectedProjectId,
    })),

  setHoveredProject: (projectId) =>
    set({ hoveredProjectId: projectId }),

  setExploded: (exploded) =>
    set({ isExploded: exploded }),

  toggleExploded: () =>
    set((state) => ({ isExploded: !state.isExploded })),

  setOrbitEnabled: (enabled) =>
    set({ isOrbitEnabled: enabled }),

  toggleOrbitEnabled: () =>
    set((state) => ({ isOrbitEnabled: !state.isOrbitEnabled })),

  triggerCameraReset: () =>
    set((state) => ({
      cameraResetTick: state.cameraResetTick + 1,
      isOrbitEnabled: false,
    })),

  resetView: () =>
    set((state) => ({
      selectedProjectId: null,
      hoveredProjectId: null,
      isExploded: false,
      isOrbitEnabled: false,
      cameraResetTick: state.cameraResetTick + 1,
    })),
}));
