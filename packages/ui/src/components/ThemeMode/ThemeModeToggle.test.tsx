import { prepareSetup } from '@ordero/test-config/react';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { THEME_MODE_STORAGE_KEY } from './constants';
import { ThemeModeProvider } from './ThemeModeProvider';
import { ThemeModeToggle } from './ThemeModeToggle';
import type { ThemeModeToggleProps } from './types';

const mockSystemColorScheme = (isDark: boolean) => {
  const listeners = new Set<() => void>();
  const mediaQuery = {
    matches: isDark,
    addEventListener: (_type: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) =>
      listeners.delete(listener),
  };

  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => mediaQuery)
  );

  return {
    change: (nextIsDark: boolean) => {
      mediaQuery.matches = nextIsDark;
      for (const listener of listeners) {
        listener();
      }
    },
  };
};

const isDocumentDark = () =>
  document.documentElement.classList.contains('dark');

describe('ThemeModeToggle', () => {
  const { setup } = prepareSetup<ThemeModeToggleProps>({
    component: ThemeModeToggle,
    wrapper: ThemeModeProvider,
  });

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('follows the light system color scheme by default', () => {
    mockSystemColorScheme(false);

    setup();

    expect(
      screen.getByRole('button', { name: 'Switch to dark theme' })
    ).toBeInTheDocument();
    expect(isDocumentDark()).toBe(false);
  });

  it('follows the dark system color scheme by default', () => {
    mockSystemColorScheme(true);

    setup();

    expect(
      screen.getByRole('button', { name: 'Switch to light theme' })
    ).toBeInTheDocument();
    expect(isDocumentDark()).toBe(true);
  });

  it('stores the theme that differs from the system color scheme', async () => {
    const user = userEvent.setup();
    mockSystemColorScheme(false);

    setup();

    await user.click(
      screen.getByRole('button', { name: 'Switch to dark theme' })
    );

    expect(isDocumentDark()).toBe(true);
    expect(localStorage.getItem(THEME_MODE_STORAGE_KEY)).toBe('dark');
    expect(
      screen.getByRole('button', { name: 'Switch to light theme' })
    ).toBeInTheDocument();
  });

  it('clears the stored theme when switching back to the system color scheme', async () => {
    const user = userEvent.setup();
    mockSystemColorScheme(false);
    localStorage.setItem(THEME_MODE_STORAGE_KEY, 'dark');

    setup();

    await user.click(
      screen.getByRole('button', { name: 'Switch to light theme' })
    );

    expect(isDocumentDark()).toBe(false);
    expect(localStorage.getItem(THEME_MODE_STORAGE_KEY)).toBeNull();
  });

  it('keeps the stored theme when the system color scheme changes', () => {
    const systemColorScheme = mockSystemColorScheme(true);
    localStorage.setItem(THEME_MODE_STORAGE_KEY, 'light');

    setup();
    act(() => systemColorScheme.change(false));
    act(() => systemColorScheme.change(true));

    expect(isDocumentDark()).toBe(false);
    expect(localStorage.getItem(THEME_MODE_STORAGE_KEY)).toBe('light');
  });

  it('applies system color scheme changes while no theme is stored', () => {
    const systemColorScheme = mockSystemColorScheme(false);

    setup();
    act(() => systemColorScheme.change(true));

    expect(isDocumentDark()).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Switch to light theme' })
    ).toBeInTheDocument();
  });

  it('uses custom accessible names', () => {
    mockSystemColorScheme(false);

    const { switchToDarkLabel } = setup({
      switchToDarkLabel: 'Включить тёмную тему',
    });

    expect(
      screen.getByRole('button', { name: switchToDarkLabel })
    ).toBeInTheDocument();
  });
});
