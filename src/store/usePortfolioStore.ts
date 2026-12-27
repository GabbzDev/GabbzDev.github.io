import { create } from 'zustand';
import { detectLocale, persistLocale, syncDocumentLocale } from '../i18n/detectLocale';
import type { Locale } from '../i18n/detectLocale';
import { TRANSLATIONS } from '../i18n/translations';

import { applyTheme, persistTheme, readTheme } from '../theme/theme';
import type { Theme } from '../theme/theme';

export type { Locale };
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
  isSceneReady: boolean;
  isPreloaderVisible: boolean;
  cameraResetTick: number;
  locale: Locale;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;

  setScrollProgress: (progress: number) => void;
  selectProject: (projectId: string | null) => void;
  setHoveredProject: (projectId: string | null) => void;
  setExploded: (exploded: boolean) => void;
  toggleExploded: () => void;
  setOrbitEnabled: (enabled: boolean) => void;
  toggleOrbitEnabled: () => void;
  setSceneReady: (ready: boolean) => void;
  finishPreloader: () => void;
  triggerCameraReset: () => void;
  resetView: () => void;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

const initialTheme = readTheme();
applyTheme(initialTheme);

const initialLocale = detectLocale();
syncDocumentLocale(initialLocale, TRANSLATIONS[initialLocale].meta);

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  scrollProgress: 0,
  activeStep: 1,
  selectedProjectId: null,
  lastSelectedProjectId: null,
  hoveredProjectId: null,
  isExploded: false,
  isOrbitEnabled: false,
  isSceneReady: false,
  isPreloaderVisible: true,
  cameraResetTick: 0,
  locale: initialLocale,
  theme: initialTheme,
  setTheme: (theme) => {
    applyTheme(theme);
    persistTheme(theme);
    set({ theme });
  },
  toggleTheme: () => get().setTheme(get().theme === 'dark' ? 'light' : 'dark'),

  setScrollProgress: (progress) => {
    const scrollProgress = clamp01(progress);
    if (scrollProgress === get().scrollProgress) return;
    const index = Math.min(PORTFOLIO_STEPS.length - 1, Math.floor(scrollProgress * PORTFOLIO_STEPS.length));
    const activeStep = PORTFOLIO_STEPS[index];
    set({ scrollProgress, activeStep, hoveredProjectId: activeStep === 3 ? get().hoveredProjectId : null });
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

  setSceneReady: (ready) => set({ isSceneReady: ready }),

  finishPreloader: () => set({ isPreloaderVisible: false }),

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

  setLocale: (locale) => {
    persistLocale(locale);
    syncDocumentLocale(locale, TRANSLATIONS[locale].meta);
    set({ locale });
  },

  toggleLocale: () =>
    set((state) => {
      const next: Locale = state.locale === 'pt' ? 'en' : 'pt';
      persistLocale(next);
      syncDocumentLocale(next, TRANSLATIONS[next].meta);
      return { locale: next };
    }),
}));
