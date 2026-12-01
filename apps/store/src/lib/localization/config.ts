export const STORE_LOCALE_COOKIE = 'ordero_store_locale';
export const DEFAULT_STORE_LOCALE = 'en-US';
export const STORE_TIME_ZONE = 'UTC';
export const STORE_LOCALES = ['en-US', 'uk-UA'] as const;
export type StoreLocale = (typeof STORE_LOCALES)[number];

export const isStoreLocale = (value: unknown): value is StoreLocale =>
  STORE_LOCALES.some((locale) => locale === value);
