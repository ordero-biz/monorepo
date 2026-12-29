import type { CreateNumberInputArgs, NumberInputParseResult } from './types';

export const createNumberInput = ({
  locale,
  numberingSystem,
  allowNegative = false,
  maxFractionDigits,
}: CreateNumberInputArgs) => {
  if (
    maxFractionDigits !== undefined &&
    (!Number.isInteger(maxFractionDigits) || maxFractionDigits < 0)
  ) {
    throw new RangeError('maxFractionDigits must be a non-negative integer.');
  }

  // Preserve the supplied JS number, including tiny values and extra precision.
  // Fraction limits constrain entry; they never round application-owned values.
  const options = { numberingSystem, maximumSignificantDigits: 21 };
  const display = new Intl.NumberFormat(locale, options);
  const editing = new Intl.NumberFormat(locale, {
    ...options,
    useGrouping: false,
  });
  const grouping = new Intl.NumberFormat(locale, {
    numberingSystem,
    maximumFractionDigits: 0,
  });
  const decimal =
    editing.formatToParts(1.1).find((part) => part.type === 'decimal')?.value ??
    '.';
  const group = grouping
    .formatToParts(123456789)
    .find((part) => part.type === 'group')?.value;
  const digits = new Map(
    Array.from({ length: 10 }, (_, digit) => [
      editing.format(digit),
      String(digit),
    ])
  );
  const negativeParts = editing.formatToParts(-1);
  const firstInteger = negativeParts.findIndex(
    (part) => part.type === 'integer'
  );
  const negativePrefix = negativeParts
    .slice(0, firstInteger)
    .map((part) => part.value)
    .join('');
  const negativeSuffix = negativeParts
    .slice(firstInteger + 1)
    .map((part) => part.value)
    .join('');
  // Intl includes direction marks that keyboards do not insert with the sign.
  const negativeAffixes = [
    { prefix: negativePrefix, suffix: negativeSuffix },
    {
      prefix:
        negativeParts.find((part) => part.type === 'minusSign')?.value ?? '-',
      suffix: '',
    },
  ];

  const asciiDigits = (text: string) => {
    let result = '';
    for (const character of text) {
      const digit = digits.get(character);
      if (digit === undefined) {
        return undefined;
      }
      result += digit;
    }
    return result;
  };

  const parse = (text: string): NumberInputParseResult => {
    if (text === '') {
      return { status: 'empty', text: '' };
    }
    let unsigned = text;
    let negative = false;
    const affixes = negativeAffixes.find(
      ({ prefix, suffix }) => text.startsWith(prefix) && text.endsWith(suffix)
    );
    if (affixes) {
      if (!allowNegative) {
        return { status: 'invalid' };
      }
      negative = true;
      unsigned = text.slice(
        affixes.prefix.length,
        affixes.suffix ? -affixes.suffix.length : undefined
      );
    }
    const pieces = unsigned.split(decimal);
    if (pieces.length > 2 || (pieces.length === 2 && maxFractionDigits === 0)) {
      return { status: 'invalid' };
    }
    const [integer, fraction] = pieces;
    const ungroupedInteger = group ? integer.split(group).join('') : integer;
    const integerDigits = asciiDigits(ungroupedInteger);
    const fractionDigits = fraction === undefined ? '' : asciiDigits(fraction);
    if (
      integerDigits === undefined ||
      fractionDigits === undefined ||
      (maxFractionDigits !== undefined &&
        fractionDigits.length > maxFractionDigits)
    ) {
      return { status: 'invalid' };
    }

    // Validate grouping before removing it. Comparing the integer alone avoids
    // floating-point rounding and supports locale-specific grouping patterns.
    if (group && integer.includes(group)) {
      if (
        !integerDigits ||
        grouping.format(BigInt(integerDigits)) !== integer
      ) {
        return { status: 'invalid' };
      }
    }
    const editingText = `${negative ? negativePrefix : ''}${ungroupedInteger}${fraction === undefined ? '' : decimal + fraction}${negative ? negativeSuffix : ''}`;
    if (!integerDigits && !fractionDigits) {
      return { status: 'partial', text: editingText };
    }
    const parsed = Number(
      `${negative ? '-' : ''}${integerDigits || '0'}.${fractionDigits}`
    );
    if (!Number.isFinite(parsed)) {
      return { status: 'invalid' };
    }
    const value = parsed === 0 ? 0 : parsed;
    if (fraction === '') {
      return { status: 'partial', text: editingText, value };
    }
    return { status: 'valid', text: editingText, value };
  };

  const format = (value: number | undefined, focused = false) => {
    if (value === undefined) {
      return '';
    }
    if (!Number.isFinite(value)) {
      throw new RangeError('Number input requires a finite value.');
    }
    return (focused ? editing : display).format(value);
  };

  return { parse, format };
};

export type NumberInput = ReturnType<typeof createNumberInput>;
