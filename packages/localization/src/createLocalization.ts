import { createNumberInput } from './createNumberInput';
import type {
  CurrencyFormatOptions,
  LocalizationOptions,
  NumberInputOptions,
  UnitFormatOptions,
} from './types';

// Cache within an instance so server requests never share mutable configuration.
const cacheKey = (options: object) =>
  JSON.stringify(
    Object.entries(options).sort(([a], [b]) => a.localeCompare(b))
  );

export const createLocalization = ({
  locale,
  timeZone = 'UTC',
  numberingSystem,
}: LocalizationOptions) => {
  const [canonicalLocale] = Intl.getCanonicalLocales(locale);

  if (!canonicalLocale) {
    throw new RangeError('A localization locale is required.');
  }

  const numbers = new Map<string, Intl.NumberFormat>();
  const dates = new Map<string, Intl.DateTimeFormat>();

  // Validate configuration eagerly, even before the first formatting call.
  new Intl.NumberFormat(canonicalLocale, { numberingSystem });
  new Intl.DateTimeFormat(canonicalLocale, { timeZone });

  const formatNumber = (
    value: number,
    options: Intl.NumberFormatOptions = {}
  ) => {
    const resolved = { numberingSystem, ...options };
    const key = cacheKey(resolved);

    let formatter = numbers.get(key);

    if (!formatter) {
      formatter = new Intl.NumberFormat(canonicalLocale, resolved);
      numbers.set(key, formatter);
    }

    return formatter.format(value);
  };

  const formatDateTime = (
    value: Date | number,
    options: Intl.DateTimeFormatOptions = {}
  ) => {
    const resolved = { timeZone, numberingSystem, ...options };
    const key = cacheKey(resolved);

    let formatter = dates.get(key);

    if (!formatter) {
      formatter = new Intl.DateTimeFormat(canonicalLocale, resolved);
      dates.set(key, formatter);
    }

    return formatter.format(value);
  };

  return {
    locale: canonicalLocale,
    timeZone,
    numberingSystem,
    createNumberInput: (options: NumberInputOptions = {}) =>
      createNumberInput({
        ...options,
        locale: canonicalLocale,
        numberingSystem,
      }),
    formatNumber,
    formatDateTime,
    formatCurrency: (value: number, options: CurrencyFormatOptions) =>
      formatNumber(value, { ...options, style: 'currency' }),
    formatUnit: (value: number, options: UnitFormatOptions) =>
      formatNumber(value, { ...options, style: 'unit' }),
  };
};

export type Localization = ReturnType<typeof createLocalization>;
