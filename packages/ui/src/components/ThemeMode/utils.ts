import {
  THEME_MODE_DARK_CLASS_NAME,
  THEME_MODE_DARK_MEDIA_QUERY,
  THEME_MODE_STORAGE_KEY,
} from './constants';
import type { ResolvedThemeMode, ThemeMode } from './types';

const isStoredThemeMode = (value: string | null): value is ResolvedThemeMode =>
  value === 'light' || value === 'dark';

export const readStoredThemeMode = (): ThemeMode => {
  try {
    const storedThemeMode = localStorage.getItem(THEME_MODE_STORAGE_KEY);

    return isStoredThemeMode(storedThemeMode) ? storedThemeMode : 'system';
  } catch {
    return 'system';
  }
};

export const writeStoredThemeMode = (themeMode: ThemeMode) => {
  try {
    if (themeMode === 'system') {
      localStorage.removeItem(THEME_MODE_STORAGE_KEY);
    } else {
      localStorage.setItem(THEME_MODE_STORAGE_KEY, themeMode);
    }
  } catch {
    // Storage can be blocked; the theme still applies for the current page.
  }
};

export const getDarkMediaQuery = () =>
  typeof window.matchMedia === 'function'
    ? window.matchMedia(THEME_MODE_DARK_MEDIA_QUERY)
    : undefined;

export const readSystemThemeMode = (): ResolvedThemeMode =>
  getDarkMediaQuery()?.matches ? 'dark' : 'light';

export const resolveThemeMode = (
  themeMode: ThemeMode,
  systemThemeMode: ResolvedThemeMode
): ResolvedThemeMode => (themeMode === 'system' ? systemThemeMode : themeMode);

/** Puts the dark class on `<html>` from the stored preference and the OS scheme. */
export const syncDocumentThemeMode = () => {
  const resolvedThemeMode = resolveThemeMode(
    readStoredThemeMode(),
    readSystemThemeMode()
  );

  document.documentElement.classList.toggle(
    THEME_MODE_DARK_CLASS_NAME,
    resolvedThemeMode === 'dark'
  );
};
