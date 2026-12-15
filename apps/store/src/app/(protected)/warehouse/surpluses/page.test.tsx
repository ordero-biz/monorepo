import { render, screen } from '@testing-library/react';
import { surplusesQueryKeys } from '@/lib/query/surpluses/surplusesQueryKeys';
import { getServerSurpluses } from '@/lib/server/api/surpluses';
import type { PaginationSearchInput } from '@/lib/utils/url';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import SurplusesPage from './page';

const surplusesListMock = vi.hoisted(() => vi.fn());

vi.mock('@/features/surpluses', async () => ({
  ...(await vi.importActual<typeof import('@/features/surpluses')>(
    '@/features/surpluses'
  )),
  SurplusesList: (props: { paginationInput?: PaginationSearchInput }) => {
    surplusesListMock(props);

    return <div>Surpluses list</div>;
  },
  SurplusesListHeader: () => <div>Surpluses header</div>,
}));

vi.mock('@/lib/server/api/surpluses', () => ({
  getServerSurpluses: vi.fn(),
}));

const getServerSurplusesMock = vi.mocked(getServerSurpluses);

describe('SurplusesPage', () => {
  beforeEach(() => {
    getServerSurplusesMock.mockReset();
    surplusesListMock.mockReset();
  });

  it('prefetches surpluses and hydrates the query cache', async () => {
    const surpluses = {
      content: [],
      page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
    };
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);
    getServerSurplusesMock.mockResolvedValue({ ok: true, data: surpluses });

    render(await SurplusesPage(), { wrapper: TestQueryProvider });

    expect(screen.getByText('Surpluses header')).toBeVisible();
    expect(screen.getByText('Surpluses list')).toBeVisible();
    expect(getServerSurplusesMock).toHaveBeenCalledWith({ page: 1, size: 10 });
    expect(surplusesListMock).toHaveBeenCalledWith({
      paginationInput: { page: 1, size: 10 },
    });
    expect(
      queryClient.getQueryData(
        surplusesQueryKeys.listPage({ page: 1, size: 10 })
      )
    ).toEqual(surpluses);
  });

  it('prefetches surpluses with pagination from search params', async () => {
    const surpluses = {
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
    getServerSurplusesMock.mockResolvedValue({ ok: true, data: surpluses });

    render(
      await SurplusesPage({
        searchParams: Promise.resolve({
          page: '2',
          size: '25',
          sort: 'createdAt,desc',
        }),
      }),
      { wrapper: TestQueryProvider }
    );

    expect(getServerSurplusesMock).toHaveBeenCalledWith(paginationInput);
    expect(surplusesListMock).toHaveBeenCalledWith({ paginationInput });
    expect(
      queryClient.getQueryData(surplusesQueryKeys.listPage(paginationInput))
    ).toEqual(surpluses);
  });
});
