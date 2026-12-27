import { create } from 'zustand';

export type PortfolioStep = 1 | 2 | 3 | 4;

export interface PortfolioState {
  scrollProgress: number;
  stepProgress: number;
  activeStep: PortfolioStep;
  selectedProjectId: string | null;
  hoveredProjectId: string | null;
  isExploded: boolean;
  isOrbitEnabled: boolean;
  cameraResetTick: number;

  setScrollProgress: (progress: number) => void;
  setActiveStep: (step: PortfolioStep) => void;
  setScrollState: (progress: number, stepProgress: number, step: PortfolioStep) => void;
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
  stepProgress: 0,
  activeStep: 1,
  selectedProjectId: null,
  hoveredProjectId: null,
  isExploded: false,
  isOrbitEnabled: false,
  cameraResetTick: 0,

  setScrollProgress: (progress) =>
    set({ scrollProgress: clamp01(progress) }),

  setActiveStep: (step) =>
    set({ activeStep: step }),

  setScrollState: (progress, stepProgress, step) =>
    set({ scrollProgress: clamp01(progress), stepProgress: clamp01(stepProgress), activeStep: step }),

  selectProject: (projectId) =>
    set({ selectedProjectId: projectId }),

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
