import { useLocalization } from '@ordero/localization/react';
import { prepareSetup } from '@ordero/test-config/react';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { AppProviders } from './AppProviders';

const clients: QueryClient[] = [];

const QueryClientProbe = () => {
  clients.push(useQueryClient());

  return null;
};

describe('AppProviders', () => {
  beforeEach(() => {
    clients.length = 0;
  });

  it('renders children without recreating the browser query client', () => {
    const { rerender } = render(
      <AppProviders>
        <QueryClientProbe />
      </AppProviders>
    );

    rerender(
      <AppProviders>
        <QueryClientProbe />
      </AppProviders>
    );

    expect(clients).toHaveLength(2);
    expect(clients[0]).toBe(clients[1]);
  });
});

const LocalizationProbe = () => {
  const { formatNumber } = useLocalization();
  return <output>{formatNumber(1234.5)}</output>;
};

it('provides the server-selected formatting locale to store consumers', () => {
  const { setup } = prepareSetup({
    component: AppProviders,
    props: { locale: 'en-US', children: <LocalizationProbe /> },
  });
  const { renderResult } = setup();
  expect(screen.getByRole('status')).toHaveTextContent('1,234.5');
  renderResult.rerender({ locale: 'uk-UA' });
  expect(screen.getByRole('status')).toHaveTextContent('1 234,5');
});
