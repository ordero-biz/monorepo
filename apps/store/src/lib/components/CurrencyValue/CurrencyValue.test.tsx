import { LocalizationProvider } from '@ordero/localization/react';
import { screen } from '@testing-library/react';
import type { StoreLocale } from '@/lib/server/localization/config';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { CurrencyValue } from './CurrencyValue';
import type { CurrencyValueProps } from './types';

type CurrencyExampleProps = CurrencyValueProps & { locale: StoreLocale };
const CurrencyExample = ({ locale, ...props }: CurrencyExampleProps) => (
  <LocalizationProvider locale={locale}>
    <CurrencyValue {...props} />
  </LocalizationProvider>
);
const { setup } = prepareStoreSetup<CurrencyExampleProps>({
  component: CurrencyExample,
  props: { value: 1234.5, currency: 'USD', locale: 'en-US' },
});

describe('CurrencyValue', () => {
  it('updates formatting when the locale changes while retaining the currency', () => {
    const { renderResult } = setup();
    expect(screen.getByText('$1,234.50')).toBeVisible();
    renderResult.rerender({ locale: 'uk-UA' });
    expect(screen.getByText('1 234,50 USD')).toBeVisible();
    expect(screen.queryByText('$1,234.50')).not.toBeInTheDocument();
  });

  it.each([
    { value: 0, text: '$0.00' },
    { value: -12.5, text: '-$12.50' },
  ])('formats $value with currency minor units', ({ value, text }) => {
    setup({ value });
    expect(screen.getByText(text)).toBeVisible();
  });
});
