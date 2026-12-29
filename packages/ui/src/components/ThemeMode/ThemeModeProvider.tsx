'use client';

import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
} from 'react';
import {
  getSystemThemeModeServerSnapshot,
  getSystemThemeModeSnapshot,
  getThemeModeServerSnapshot,
  getThemeModeSnapshot,
  setStoredThemeMode,
  subscribeThemeMode,
} from './themeModeStore';
import type { ThemeModeContextValue, ThemeModeProviderProps } from './types';
import { resolveThemeMode, syncDocumentThemeMode } from './utils';

const ThemeModeContext = createContext<ThemeModeContextValue | null>(null);

export const useThemeMode = () => {
  const context = useContext(ThemeModeContext);

  if (!context) {
    throw new Error('useThemeMode must be used within ThemeModeProvider');
  }

  return context;
};

/**
 * Keeps the `dark` class on `<html>` in sync with the stored preference,
 * the OS color scheme and other tabs. Render `ThemeModeScript` in `<head>`
 * so the first paint already uses the right theme.
 */
export const ThemeModeProvider = ({ children }: ThemeModeProviderProps) => {
  const themeMode = useSyncExternalStore(
    subscribeThemeMode,
    getThemeModeSnapshot,
    getThemeModeServerSnapshot
  );
  const systemThemeMode = useSyncExternalStore(
    subscribeThemeMode,
    getSystemThemeModeSnapshot,
    getSystemThemeModeServerSnapshot
  );

  // React resets `<html>` attributes when Strict Mode remounts in development.
  useLayoutEffect(syncDocumentThemeMode, []);

  const themeModeContext = useMemo<ThemeModeContextValue>(
    () => ({
      resolvedThemeMode: resolveThemeMode(themeMode, systemThemeMode),
      setThemeMode: setStoredThemeMode,
      systemThemeMode,
      themeMode,
    }),
    [themeMode, systemThemeMode]
  );

  return (
    <ThemeModeContext.Provider value={themeModeContext}>
      {children}
    </ThemeModeContext.Provider>
  );
};
