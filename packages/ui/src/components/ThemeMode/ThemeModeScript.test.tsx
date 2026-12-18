import { render } from '@testing-library/react';
import { THEME_MODE_STORAGE_KEY } from './constants';
import { ThemeModeScript } from './ThemeModeScript';

const runThemeModeScript = () => {
  const { container, unmount } = render(<ThemeModeScript />);
  const script = container.querySelector('script')?.textContent ?? '';

  unmount();
  // biome-ignore lint/security/noGlobalEval: runs the inline script the way the browser does before hydration
  window.eval(script);
};

const mockSystemColorScheme = (isDark: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: isDark }))
  );

const isDocumentDark = () =>
  document.documentElement.classList.contains('dark');

describe('ThemeModeScript', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('applies the dark system color scheme when no theme is stored', () => {
    mockSystemColorScheme(true);

    runThemeModeScript();

    expect(isDocumentDark()).toBe(true);
  });

  it('applies the stored theme over the system color scheme', () => {
    mockSystemColorScheme(true);
    localStorage.setItem(THEME_MODE_STORAGE_KEY, 'light');

    runThemeModeScript();

    expect(isDocumentDark()).toBe(false);
  });

  it('applies the stored dark theme', () => {
    mockSystemColorScheme(false);
    localStorage.setItem(THEME_MODE_STORAGE_KEY, 'dark');

    runThemeModeScript();

    expect(isDocumentDark()).toBe(true);
  });
});
