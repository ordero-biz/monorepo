import { createNumberInput } from './createNumberInput';

describe('locale-only number input', () => {
  it.each([
    ['en-US', '1,234.50', '1234.50'],
    ['uk-UA', '1\u00a0234,50', '1234,50'],
    ['en-IN', '12,34,567.50', '1234567.50'],
  ])('accepts %s grouping and removes it for editing', (locale, text, editingText) => {
    expect(createNumberInput({ locale }).parse(text)).toEqual({
      status: 'valid',
      text: editingText,
      value: Number(editingText.replace(',', '.')),
    });
  });

  it.each([
    '12,34',
    '1.234,56',
    '12abc',
    '1e3',
    '0x10',
    'NaN',
    'Infinity',
    '１２',
    '١٢',
    ' 12',
    '12 ',
    '+12',
    '1,,234',
    '1,23,456',
    '1.2.3',
    '1.2,3',
  ])('rejects unsupported English input %s in full', (text) => {
    expect(createNumberInput({ locale: 'en-US' }).parse(text).status).toBe(
      'invalid'
    );
  });

  it.each([
    '1234.5',
    '1,234.50',
    '1 234,5',
    '1\u202f234,5',
    '12\u00a034,5',
  ])('rejects unsupported Ukrainian input %s', (text) => {
    expect(createNumberInput({ locale: 'uk-UA' }).parse(text).status).toBe(
      'invalid'
    );
  });

  it('distinguishes empty input, partial drafts, and complete numeric values', () => {
    const input = createNumberInput({ locale: 'uk-UA', allowNegative: true });
    expect(input.parse('')).toEqual({ status: 'empty', text: '' });
    expect(input.parse('-')).toEqual({ status: 'partial', text: '-' });
    expect(input.parse('-,')).toEqual({ status: 'partial', text: '-,' });
    expect(input.parse('12,')).toEqual({
      status: 'partial',
      text: '12,',
      value: 12,
    });
    expect(input.parse(',5')).toEqual({
      status: 'valid',
      text: ',5',
      value: 0.5,
    });
    expect(input.parse('-12,50')).toEqual({
      status: 'valid',
      text: '-12,50',
      value: -12.5,
    });
  });

  it('validates negatives and fractional precision without truncation', () => {
    const input = createNumberInput({ locale: 'en-US', maxFractionDigits: 2 });
    expect(input.parse('-1').status).toBe('invalid');
    expect(input.parse('12.345').status).toBe('invalid');
    expect(input.parse('12.30').status).toBe('valid');
    expect(
      createNumberInput({ locale: 'en-US', maxFractionDigits: 0 }).parse('12.')
        .status
    ).toBe('invalid');
    expect(() =>
      createNumberInput({ locale: 'en-US', maxFractionDigits: -1 })
    ).toThrow(RangeError);
  });

  it('preserves application-owned numbers and tiny magnitudes when formatting', () => {
    const input = createNumberInput({ locale: 'en-US', maxFractionDigits: 2 });
    expect(input.format(1234.56789)).toBe('1,234.56789');
    expect(input.format(1234.56789, true)).toBe('1234.56789');
    const unrestricted = createNumberInput({ locale: 'en-US' });
    expect(
      unrestricted.parse(input.format(Number.MIN_VALUE, true))
    ).toMatchObject({
      value: Number.MIN_VALUE,
    });
    expect(input.format(undefined)).toBe('');
    expect(() => input.format(Infinity)).toThrow(RangeError);
  });

  it('uses only the configured numbering system and localized sign', () => {
    const input = createNumberInput({
      locale: 'ar-EG',
      numberingSystem: 'arab',
      allowNegative: true,
    });
    expect(input.parse(input.format(-1234.5))).toMatchObject({
      status: 'valid',
      value: -1234.5,
    });
    expect(input.parse('1234.5').status).toBe('invalid');
    expect(input.parse('١٢٣٤٫٥')).toMatchObject({
      status: 'valid',
      value: 1234.5,
    });
  });

  it.each([
    ['ar-EG', '-', '١٢٫٥'],
    ['fa-IR', '−', '۱۲٫۵'],
  ])('accepts the %s minus sign without direction marks', (locale, sign, digits) => {
    const input = createNumberInput({ locale, allowNegative: true });
    expect(input.parse(sign)).toMatchObject({ status: 'partial' });
    expect(input.parse(sign + digits)).toMatchObject({
      status: 'valid',
      value: -12.5,
    });
    expect(input.parse(input.format(-12.5))).toMatchObject({
      status: 'valid',
      value: -12.5,
    });
    expect(createNumberInput({ locale }).parse(sign + digits)).toEqual({
      status: 'invalid',
    });
  });

  it('validates grouped integers without rounding them during grouping validation', () => {
    expect(
      createNumberInput({ locale: 'en-US' }).parse(
        '1,234,567,890,123,456,789,012'
      )
    ).toMatchObject({
      status: 'valid',
      value: Number('1234567890123456789012'),
    });
  });

  it('never guesses the source locale of an ambiguous number', () => {
    expect(createNumberInput({ locale: 'en-US' }).parse('1,234')).toMatchObject(
      { value: 1234 }
    );
    expect(createNumberInput({ locale: 'uk-UA' }).parse('1,234')).toMatchObject(
      { value: 1.234 }
    );
  });

  it('normalizes negative zero values to 0 while preserving the editing draft', () => {
    const input = createNumberInput({ locale: 'en-US', allowNegative: true });
    const result = input.parse('-0');
    expect(result).toEqual({ status: 'valid', text: '-0', value: 0 });
    expect(result.status === 'valid' && Object.is(result.value, 0)).toBe(true);
    expect(input.parse('-0.')).toEqual({
      status: 'partial',
      text: '-0.',
      value: 0,
    });
    expect(input.parse('-0.5')).toEqual({
      status: 'valid',
      text: '-0.5',
      value: -0.5,
    });
  });
});
