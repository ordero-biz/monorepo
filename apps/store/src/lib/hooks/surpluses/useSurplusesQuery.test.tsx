import { renderHook, waitFor } from '@testing-library/react';
import { getSurpluses } from '@/lib/client/api/surpluses';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import { useSurplusesQuery } from './useSurplusesQuery';

vi.mock('@/lib/client/api/surpluses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/surpluses')>(
    '@/lib/client/api/surpluses'
  )),
  getSurpluses: vi.fn(),
}));

const getSurplusesMock = vi.mocked(getSurpluses);

describe('useSurplusesQuery', () => {
  beforeEach(() => {
    getSurplusesMock.mockReset();
  });

  it('returns paginated surpluses and reuses fresh cached data', async () => {
    const paginationInput = { page: 1, size: 10 };
    const surpluses = {
      content: [],
      page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
    };
    getSurplusesMock.mockResolvedValue({ ok: true, data: surpluses });
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);
    const { result, rerender } = renderHook(
      () => useSurplusesQuery(paginationInput),
      { wrapper: TestQueryProvider }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(surpluses);

    rerender();

    expect(getSurplusesMock).toHaveBeenCalledTimes(1);
    expect(getSurplusesMock).toHaveBeenCalledWith(paginationInput);
  });
});
