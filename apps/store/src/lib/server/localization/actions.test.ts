const { set, cookies } = vi.hoisted(() => ({ set: vi.fn(), cookies: vi.fn() }));
vi.mock('next/headers', () => ({ cookies }));

import { setStoreLocale } from './actions';

describe('setStoreLocale', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    cookies.mockResolvedValue({ set });
  });

  it('saves a supported formatting preference for subsequent rendering', async () => {
    await setStoreLocale('uk-UA');
    expect(set).toHaveBeenCalledWith(
      'ordero_store_locale',
      'uk-UA',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 31536000,
      })
    );
  });

  it('rejects unsupported preferences before accessing cookies', async () => {
    await expect(setStoreLocale('de-DE')).rejects.toThrow(
      'Unsupported store locale.'
    );
    expect(cookies).not.toHaveBeenCalled();
    expect(set).not.toHaveBeenCalled();
  });
});
