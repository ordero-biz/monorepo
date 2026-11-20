import { prepareSetup } from '@ordero/test-config/react';
import { screen } from '@testing-library/react';
import { useState } from 'react';
import { LocalizationProvider, useLocalization } from './LocalizationProvider';
import type { LocalizationProviderProps } from './types';

const Probe = () => {
  const { formatNumber, formatDateTime } = useLocalization();
  const [value] = useState(1234.5);
  return (
    <output>
      {formatNumber(value)} /{' '}
      {formatDateTime(new Date('2026-01-01T01:00:00Z'), { dateStyle: 'short' })}
    </output>
  );
};

const { setup } = prepareSetup<LocalizationProviderProps>({
  component: LocalizationProvider,
  props: { locale: 'en-US', children: <Probe /> },
});

it('updates consumers when locale and time zone props change', () => {
  const { renderResult } = setup();
  expect(screen.getByRole('status').textContent).toBe('1,234.5 / 1/1/26');
  renderResult.rerender({ locale: 'de-DE', timeZone: 'America/New_York' });
  expect(screen.getByRole('status').textContent).toBe('1.234,5 / 31.12.25');
});
