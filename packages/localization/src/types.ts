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

export type NumberInputOptions = {
  allowNegative?: boolean;
  maxFractionDigits?: number;
};

export type NumberInputParseResult =
  | { status: 'empty'; text: '' }
  | { status: 'partial'; text: string; value?: number }
  | { status: 'valid'; text: string; value: number }
  | { status: 'invalid' };

export type CreateNumberInputArgs = NumberInputOptions &
  Pick<LocalizationOptions, 'locale' | 'numberingSystem'>;
