import { renderHook, waitFor } from '@testing-library/react';
import { getInventoryCount } from '@/lib/client/api/inventory-counts';
import { INVENTORY_COUNT_STATUS } from '@/lib/domain/inventory-counts/constants';
import type { InventoryCountDetails } from '@/lib/domain/inventory-counts/types';
import { inventoryCountsQueryKeys } from '@/lib/query/inventory-counts/inventoryCountsQueryKeys';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import { useInventoryCountQuery } from './useInventoryCountQuery';

vi.mock('@/lib/client/api/inventory-counts', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/inventory-counts')>(
    '@/lib/client/api/inventory-counts'
  )),
  getInventoryCount: vi.fn(),
}));

const inventoryCount = {
  id: 7,
  warehouse: { id: 3, name: 'Main warehouse', status: 'ACTIVE' },
  inventoryCountNumber: 'INV-007',
  status: INVENTORY_COUNT_STATUS.IN_PROGRESS,
  comment: null,
  startedAt: '2026-12-31T10:00:00Z',
  startedBy: 'owner@example.test',
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-30T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-31T10:00:00Z',
  updatedBy: 'owner@example.test',
  version: 1,
  inventoryCountEntries: [],
} satisfies InventoryCountDetails;

const getInventoryCountMock = vi.mocked(getInventoryCount);

describe('useInventoryCountQuery', () => {
  beforeEach(() => {
    getInventoryCountMock.mockReset();
  });

  it('loads a saved inventory count by id', async () => {
    getInventoryCountMock.mockResolvedValue({ ok: true, data: inventoryCount });
    const TestQueryProvider = createTestQueryProvider(createTestQueryClient());
    const { result } = renderHook(() => useInventoryCountQuery('7'), {
      wrapper: TestQueryProvider,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(inventoryCount);
    expect(getInventoryCountMock).toHaveBeenCalledWith('7');
  });

  it('uses the prefetched detail without another client request', () => {
    const queryClient = createTestQueryClient();
    queryClient.setQueryData(
      inventoryCountsQueryKeys.detail(7),
      inventoryCount
    );
    const { result } = renderHook(() => useInventoryCountQuery('7'), {
      wrapper: createTestQueryProvider(queryClient),
    });

    expect(result.current.data).toEqual(inventoryCount);
    expect(getInventoryCountMock).not.toHaveBeenCalled();
  });
});
