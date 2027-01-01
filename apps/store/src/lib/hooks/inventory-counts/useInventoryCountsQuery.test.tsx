import { renderHook, waitFor } from '@testing-library/react';
import { getInventoryCounts } from '@/lib/client/api/inventory-counts';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import { useInventoryCountsQuery } from './useInventoryCountsQuery';

vi.mock('@/lib/client/api/inventory-counts', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/inventory-counts')>(
    '@/lib/client/api/inventory-counts'
  )),
  getInventoryCounts: vi.fn(),
}));

const getInventoryCountsMock = vi.mocked(getInventoryCounts);

describe('useInventoryCountsQuery', () => {
  beforeEach(() => {
    getInventoryCountsMock.mockReset();
  });

  it('returns paginated inventory counts and reuses fresh cached data', async () => {
    const paginationInput = { page: 1, size: 10 };
    const filter = { warehouseId: 3, status: 'IN_PROGRESS' as const };
    const inventoryCounts = {
      content: [],
      page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
    };
    getInventoryCountsMock.mockResolvedValue({
      ok: true,
      data: inventoryCounts,
    });
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);
    const { result, rerender } = renderHook(
      () => useInventoryCountsQuery(paginationInput, filter),
      { wrapper: TestQueryProvider }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(inventoryCounts);

    rerender();

    expect(getInventoryCountsMock).toHaveBeenCalledTimes(1);
    expect(getInventoryCountsMock).toHaveBeenCalledWith(
      paginationInput,
      filter
    );
  });
});
