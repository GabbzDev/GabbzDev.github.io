export type Theme = 'light' | 'dark';

const storageKey = 'gabbz-theme';
const TRANSITION_CLASS = 'theme-transitioning';
/** Slightly longer than the 350ms transition in index.css. */
const TRANSITION_MS = 400;
let transitionTimer: number | undefined;

export function readTheme(): Theme {
  try {
    return localStorage.getItem(storageKey) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function startThemeTransition(root: HTMLElement) {
  window.clearTimeout(transitionTimer);
  root.classList.remove(TRANSITION_CLASS);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add(TRANSITION_CLASS);
  transitionTimer = window.setTimeout(() => root.classList.remove(TRANSITION_CLASS), TRANSITION_MS);
}

export function applyTheme(theme: Theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  // The initial call has no previous theme, so the page never fades in on load.
  if (root.dataset.theme && root.dataset.theme !== theme) startThemeTransition(root);
  root.dataset.theme = theme;
  root.classList.toggle('dark', theme === 'dark');
}

export function persistTheme(theme: Theme) {
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    // In restricted browsing contexts the current session still follows the switch.
  }
}
