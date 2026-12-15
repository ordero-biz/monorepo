import { renderHook, waitFor } from '@testing-library/react';
import { getLosses } from '@/lib/client/api/losses';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import { useLossesQuery } from './useLossesQuery';

vi.mock('@/lib/client/api/losses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/losses')>(
    '@/lib/client/api/losses'
  )),
  getLosses: vi.fn(),
}));

const getLossesMock = vi.mocked(getLosses);

describe('useLossesQuery', () => {
  beforeEach(() => {
    getLossesMock.mockReset();
  });

  it('returns paginated losses and reuses fresh cached data', async () => {
    const paginationInput = { page: 1, size: 10 };
    const losses = {
      content: [],
      page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
    };
    getLossesMock.mockResolvedValue({ ok: true, data: losses });
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);
    const { result, rerender } = renderHook(
      () => useLossesQuery(paginationInput),
      { wrapper: TestQueryProvider }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(losses);

    rerender();

    expect(getLossesMock).toHaveBeenCalledTimes(1);
    expect(getLossesMock).toHaveBeenCalledWith(paginationInput);
  });
});
