import { createLocalization } from './createLocalization';

describe('createLocalization', () => {
  it('formats numbers with the configured locale and per-call precision', () => {
    const localization = createLocalization({ locale: 'de-DE' });
    expect(localization.formatNumber(1234.5)).toBe('1.234,5');
    expect(localization.formatNumber(12.5, { minimumFractionDigits: 2 })).toBe(
      '12,50'
    );
    expect(localization.formatNumber(1234.5, { useGrouping: false })).toBe(
      '1234,5'
    );
  });

  it('keeps currency and measurement units explicit', () => {
    const localization = createLocalization({ locale: 'en-US' });
    expect(localization.formatCurrency(1234.5, { currency: 'USD' })).toBe(
      '$1,234.50'
    );
    expect(
      localization.formatUnit(12, { unit: 'kilometer', unitDisplay: 'long' })
    ).toBe('12 kilometers');
  });

  it('formats dates and times with a deterministic default and explicit overrides', () => {
    const localization = createLocalization({ locale: 'en-US' });
    const instant = new Date('2026-01-01T01:30:00Z');
    expect(localization.formatDateTime(instant, { dateStyle: 'short' })).toBe(
      '1/1/26'
    );
    expect(
      localization.formatDateTime(instant, {
        dateStyle: 'short',
        timeZone: 'America/New_York',
      })
    ).toBe('12/31/25');
    expect(localization.formatDateTime(instant, { timeStyle: 'short' })).toBe(
      '1:30 AM'
    );
  });

  it('keeps independent locale instances isolated', () => {
    const english = createLocalization({ locale: 'en-US' });
    const german = createLocalization({ locale: 'de-DE' });
    expect(english.formatNumber(12.5)).toBe('12.5');
    expect(german.formatNumber(12.5)).toBe('12,5');
    expect(english.formatNumber(12.5)).toBe('12.5');
  });

  it('supports numbering systems and canonicalizes locale tags', () => {
    const localization = createLocalization({
      locale: 'EN-us',
      numberingSystem: 'arab',
    });
    expect(localization.locale).toBe('en-US');
    expect(localization.formatNumber(12)).toBe('١٢');
  });

  it('rejects missing locales and invalid time zones eagerly', () => {
    expect(() => createLocalization({ locale: '' })).toThrow(RangeError);
    expect(() =>
      createLocalization({ locale: 'en-US', timeZone: 'invalid' })
    ).toThrow(RangeError);
  });
});
