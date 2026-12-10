import { render, screen } from '@testing-library/react';
import { lossesQueryKeys } from '@/lib/query/losses/lossesQueryKeys';
import { getServerLosses } from '@/lib/server/api/losses';
import type { PaginationSearchInput } from '@/lib/utils/url';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import LossesPage from './page';

const lossesListMock = vi.hoisted(() => vi.fn());

vi.mock('@/features/losses', async () => ({
  ...(await vi.importActual<typeof import('@/features/losses')>(
    '@/features/losses'
  )),
  LossesList: (props: { paginationInput?: PaginationSearchInput }) => {
    lossesListMock(props);

    return <div>Losses list</div>;
  },
  LossesListHeader: () => <div>Losses header</div>,
}));

vi.mock('@/lib/server/api/losses', () => ({
  getServerLosses: vi.fn(),
}));

const getServerLossesMock = vi.mocked(getServerLosses);

describe('LossesPage', () => {
  beforeEach(() => {
    getServerLossesMock.mockReset();
    lossesListMock.mockReset();
  });

  it('prefetches losses and hydrates the query cache', async () => {
    const losses = {
      content: [],
      page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
    };
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);
    getServerLossesMock.mockResolvedValue({ ok: true, data: losses });

    render(await LossesPage(), { wrapper: TestQueryProvider });

    expect(screen.getByText('Losses header')).toBeVisible();
    expect(screen.getByText('Losses list')).toBeVisible();
    expect(getServerLossesMock).toHaveBeenCalledWith({ page: 1, size: 10 });
    expect(lossesListMock).toHaveBeenCalledWith({
      paginationInput: { page: 1, size: 10 },
    });
    expect(
      queryClient.getQueryData(lossesQueryKeys.listPage({ page: 1, size: 10 }))
    ).toEqual(losses);
  });

  it('prefetches losses with pagination from search params', async () => {
    const losses = {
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
    getServerLossesMock.mockResolvedValue({ ok: true, data: losses });

    render(
      await LossesPage({
        searchParams: Promise.resolve({
          page: '2',
          size: '25',
          sort: 'createdAt,desc',
        }),
      }),
      { wrapper: TestQueryProvider }
    );

    expect(getServerLossesMock).toHaveBeenCalledWith(paginationInput);
    expect(lossesListMock).toHaveBeenCalledWith({ paginationInput });
    expect(
      queryClient.getQueryData(lossesQueryKeys.listPage(paginationInput))
    ).toEqual(losses);
  });
});
