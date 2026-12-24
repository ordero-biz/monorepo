import { render, screen } from '@testing-library/react';
import { suppliesQueryKeys } from '@/lib/query/supplies/suppliesQueryKeys';
import { getServerSupplies } from '@/lib/server/api/supplies';
import type { PaginationSearchInput } from '@/lib/utils/url';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import SuppliesPage from './page';

const suppliesListViewMock = vi.hoisted(() => vi.fn());

vi.mock('@/features/supplies', async () => ({
  ...(await vi.importActual<typeof import('@/features/supplies')>(
    '@/features/supplies'
  )),
  SuppliesListView: (props: { paginationInput?: PaginationSearchInput }) => {
    suppliesListViewMock(props);

    return <div>Supplies list</div>;
  },
}));

vi.mock('@/lib/server/api/supplies', () => ({
  getServerSupplies: vi.fn(),
}));

const getServerSuppliesMock = vi.mocked(getServerSupplies);

describe('SuppliesPage', () => {
  beforeEach(() => {
    getServerSuppliesMock.mockReset();
    suppliesListViewMock.mockReset();
  });

  it('prefetches supplies and hydrates the query cache', async () => {
    const supplies = {
      content: [],
      page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
    };
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);
    getServerSuppliesMock.mockResolvedValue({ ok: true, data: supplies });

    render(await SuppliesPage(), { wrapper: TestQueryProvider });

    expect(screen.getByText('Supplies list')).toBeVisible();
    expect(getServerSuppliesMock).toHaveBeenCalledWith(
      { page: 1, size: 10 },
      undefined
    );
    expect(suppliesListViewMock).toHaveBeenCalledWith({
      paginationInput: { page: 1, size: 10 },
    });
    expect(
      queryClient.getQueryData(
        suppliesQueryKeys.listPage({ page: 1, size: 10 })
      )
    ).toEqual(supplies);
  });

  it('prefetches supplies with pagination and search from search params', async () => {
    const supplies = {
      content: [],
      page: { size: 25, number: 1, totalElements: 0, totalPages: 0 },
    };
    const paginationInput = {
      page: 2,
      size: 25,
      sort: ['createdAt,desc'],
    };
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);
    getServerSuppliesMock.mockResolvedValue({ ok: true, data: supplies });

    render(
      await SuppliesPage({
        searchParams: Promise.resolve({
          page: '2',
          size: '25',
          sort: 'createdAt,desc',
          search: ' SUP-001 ',
        }),
      }),
      { wrapper: TestQueryProvider }
    );

    expect(getServerSuppliesMock).toHaveBeenCalledWith(paginationInput, {
      search: 'SUP-001',
    });
    expect(suppliesListViewMock).toHaveBeenCalledWith({ paginationInput });
    expect(
      queryClient.getQueryData(
        suppliesQueryKeys.listPage(paginationInput, { search: 'SUP-001' })
      )
    ).toEqual(supplies);
  });
});
