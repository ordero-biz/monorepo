import { THEME_MODE_STORAGE_KEY } from './constants';
import type { ResolvedThemeMode, ThemeMode } from './types';
import {
  getDarkMediaQuery,
  readStoredThemeMode,
  readSystemThemeMode,
  syncDocumentThemeMode,
  writeStoredThemeMode,
} from './utils';

const subscribers = new Set<() => void>();
let darkMediaQuery: MediaQueryList | undefined;

const handleThemeModeChange = () => {
  syncDocumentThemeMode();

  for (const onChange of subscribers) {
    onChange();
  }
};

const handleStorage = (event: StorageEvent) => {
  if (event.key === null || event.key === THEME_MODE_STORAGE_KEY) {
    handleThemeModeChange();
  }
};

export const subscribeThemeMode = (onChange: () => void) => {
  if (subscribers.size === 0) {
    darkMediaQuery = getDarkMediaQuery();
    darkMediaQuery?.addEventListener('change', handleThemeModeChange);
    window.addEventListener('storage', handleStorage);
  }
  subscribers.add(onChange);

  return () => {
    subscribers.delete(onChange);
    if (subscribers.size === 0) {
      darkMediaQuery?.removeEventListener('change', handleThemeModeChange);
      darkMediaQuery = undefined;
      window.removeEventListener('storage', handleStorage);
    }
  };
};

export const getThemeModeSnapshot = (): ThemeMode => readStoredThemeMode();

export const getThemeModeServerSnapshot = (): ThemeMode => 'system';

export const getSystemThemeModeSnapshot = (): ResolvedThemeMode =>
  readSystemThemeMode();

export const getSystemThemeModeServerSnapshot = (): ResolvedThemeMode =>
  'light';

export const setStoredThemeMode = (themeMode: ThemeMode) => {
  writeStoredThemeMode(themeMode);
  handleThemeModeChange();
};
