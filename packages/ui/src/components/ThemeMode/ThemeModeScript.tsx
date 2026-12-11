import {
  THEME_MODE_DARK_CLASS_NAME,
  THEME_MODE_DARK_MEDIA_QUERY,
  THEME_MODE_STORAGE_KEY,
} from './constants';

const themeModeScript = `(function(){try{var m=localStorage.getItem('${THEME_MODE_STORAGE_KEY}');var d=m==='dark'||(m!=='light'&&window.matchMedia('${THEME_MODE_DARK_MEDIA_QUERY}').matches);document.documentElement.classList.toggle('${THEME_MODE_DARK_CLASS_NAME}',d)}catch(e){}})()`;

/**
 * Applies the stored or OS theme before the first paint. Render it in the
 * root layout `<head>` and add `suppressHydrationWarning` to `<html>`.
 */
export const ThemeModeScript = () => (
  // biome-ignore lint/security/noDangerouslySetInnerHtml: static inline script built from constants, required to avoid a flash of the wrong theme
  <script dangerouslySetInnerHTML={{ __html: themeModeScript }} />
);
