import { ThemeModeProvider } from '@ordero/ui';
import { render, screen } from '@testing-library/react';
import ProtectedLayout from './layout';

const { requireAuthenticatedRouteMock } = vi.hoisted(() => ({
  requireAuthenticatedRouteMock: vi.fn<() => Promise<void>>(),
}));

vi.mock('@/lib/hooks/auth/useLogOut', () => ({
  useLogOut: () => ({
    isLoggingOut: false,
    logOut: vi.fn(),
  }),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => undefined }),
}));

vi.mock('@/lib/server/authPageGuard', () => ({
  requireAuthenticatedRoute: requireAuthenticatedRouteMock,
}));

describe('ProtectedLayout', () => {
  beforeEach(() => {
    requireAuthenticatedRouteMock.mockReset();
  });

  it('checks authentication before rendering the app shell', async () => {
    requireAuthenticatedRouteMock.mockResolvedValue(undefined);

    render(await ProtectedLayout({ children: <div>Store content</div> }), {
      wrapper: ThemeModeProvider,
    });

    expect(requireAuthenticatedRouteMock).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Store content')).toBeVisible();
  });
});
