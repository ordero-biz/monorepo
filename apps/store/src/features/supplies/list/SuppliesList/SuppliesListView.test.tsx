import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getSupplies } from '@/lib/client/api/supplies';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SuppliesListView } from './SuppliesListView';

const mocks = vi.hoisted(() => ({
  pathname: '/warehouse/supplies',
  push: vi.fn(),
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  usePathname: () => mocks.pathname,
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
  useSearchParams: () => mocks.searchParams,
}));

vi.mock('@/lib/client/api/supplies', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/supplies')>(
    '@/lib/client/api/supplies'
  )),
  getSupplies: vi.fn(),
}));

const getSuppliesMock = vi.mocked(getSupplies);

const { setup } = prepareStoreSetup({
  component: SuppliesListView,
});

describe('SuppliesListView', () => {
  beforeEach(() => {
    getSuppliesMock.mockReset();
    mocks.push.mockReset();
    mocks.replace.mockReset();
    mocks.searchParams = new URLSearchParams('page=2&size=25');
    getSuppliesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { size: 25, number: 1, totalElements: 51, totalPages: 3 },
      },
    });
  });

  it('searches from the first page and keeps the search when the page changes', async () => {
    const user = userEvent.setup();

    setup();

    await screen.findByText('No supplies found.');
    const searchField = screen.getByRole('searchbox', {
      name: 'Search supplies',
    });
    await user.type(searchField, 'INV-1');

    expect(
      await screen.findByText('No supplies match your search.')
    ).toBeVisible();
    expect(searchField).toHaveFocus();
    expect(mocks.replace).toHaveBeenCalledExactlyOnceWith(
      '/warehouse/supplies?page=1&size=25&search=INV-1',
      { scroll: false }
    );
    await waitFor(() => {
      expect(getSuppliesMock).toHaveBeenLastCalledWith(
        { page: 1, size: 25 },
        { search: 'INV-1' }
      );
    });

    await user.click(screen.getByRole('button', { name: 'Go to next page' }));

    expect(mocks.push).toHaveBeenCalledWith(
      '/warehouse/supplies?page=2&size=25&search=INV-1',
      { scroll: false }
    );
  });
});
