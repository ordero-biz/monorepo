'use client';

import { Moon, Sun } from 'lucide-react';
import { IconButton } from '@/ui/components/IconButton';
import { useThemeMode } from './ThemeModeProvider';
import type { ThemeModeToggleProps } from './types';

/**
 * Switches to the opposite of the theme on screen. Picking the theme that
 * matches the OS clears the stored choice, so the app follows the OS again.
 */
export const ThemeModeToggle = ({
  switchToDarkLabel = 'Switch to dark theme',
  switchToLightLabel = 'Switch to light theme',
}: ThemeModeToggleProps) => {
  const { resolvedThemeMode, setThemeMode, systemThemeMode } = useThemeMode();

  const nextThemeMode = resolvedThemeMode === 'dark' ? 'light' : 'dark';

  return (
    <IconButton
      aria-label={
        nextThemeMode === 'dark' ? switchToDarkLabel : switchToLightLabel
      }
      color="inherit"
      onClick={() =>
        setThemeMode(
          nextThemeMode === systemThemeMode ? 'system' : nextThemeMode
        )
      }
    >
      <Moon aria-hidden="true" className="dark:hidden" />
      <Sun aria-hidden="true" className="hidden dark:block" />
    </IconButton>
  );
};
