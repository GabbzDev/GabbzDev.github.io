export type Theme = 'light' | 'dark';

const storageKey = 'gabbz-theme';

export function readTheme(): Theme {
  try {
    return localStorage.getItem(storageKey) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function applyTheme(theme: Theme) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

export function persistTheme(theme: Theme) {
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    // In restricted browsing contexts the current session still follows the switch.
  }
}
