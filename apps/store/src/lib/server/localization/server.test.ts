vi.mock('server-only', () => ({}));
const { get } = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get }) }));

import { getStoreLocale, getStoreLocalization } from './server';

describe('store localization', () => {
  it.each([
    undefined,
    'unsupported',
    'de-DE',
    '',
  ])('falls back to en-US for %s', async (value) => {
    get.mockReturnValue(value === undefined ? undefined : { value });
    expect(await getStoreLocale()).toBe('en-US');
  });

  it('uses the saved formatting locale for server formatters', async () => {
    get.mockReturnValue({ value: 'uk-UA' });
    expect(await getStoreLocale()).toBe('uk-UA');
    expect((await getStoreLocalization()).formatNumber(1234.5)).toBe(
      '1\u00a0234,5'
    );
  });
});
