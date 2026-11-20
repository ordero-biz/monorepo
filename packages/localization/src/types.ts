export type LocalizationOptions = {
  locale: string;
  timeZone?: string;
  numberingSystem?: string;
};

export type CurrencyFormatOptions = Omit<
  Intl.NumberFormatOptions,
  'style' | 'currency'
> & { currency: string };

export type UnitFormatOptions = Omit<
  Intl.NumberFormatOptions,
  'style' | 'unit'
> & { unit: string };
