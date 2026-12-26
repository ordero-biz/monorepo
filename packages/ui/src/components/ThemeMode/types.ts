import type { ReactNode } from 'react';

/** Stored user preference; `system` follows the OS color scheme. */
export type ThemeMode = 'light' | 'dark' | 'system';

/** Color scheme that is actually applied to the document. */
export type ResolvedThemeMode = Exclude<ThemeMode, 'system'>;

export type ThemeModeContextValue = {
  resolvedThemeMode: ResolvedThemeMode;
  setThemeMode: (themeMode: ThemeMode) => void;
  systemThemeMode: ResolvedThemeMode;
  themeMode: ThemeMode;
};

export type ThemeModeProviderProps = {
  children: ReactNode;
};

export type ThemeModeToggleProps = {
  /** Accessible name of the button while the light theme is shown. */
  switchToDarkLabel?: string;
  /** Accessible name of the button while the dark theme is shown. */
  switchToLightLabel?: string;
};
