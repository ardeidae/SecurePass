import type { ThemePreference } from '../types/settings';

/**
 * Applies the theme immediately, without reload. `auto` removes the attribute so
 * that the CSS follows `prefers-color-scheme`.
 */
export function applyTheme(
  theme: ThemePreference,
  root: HTMLElement = document.documentElement,
): void {
  if (theme === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
}

/** Effective scheme, resolving `auto` through the media query. */
export function effectiveScheme(theme: ThemePreference): 'light' | 'dark' {
  if (theme !== 'auto') return theme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
