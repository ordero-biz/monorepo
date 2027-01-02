import { QueryClient } from '@tanstack/react-query';
import { INVENTORY_COUNT_STATUS } from '@/lib/domain/inventory-counts/constants';
import type { InventoryCountDetails } from '@/lib/domain/inventory-counts/types';
import {
  inventoryCountQueryOptions,
  inventoryCountsListQueryOptions,
} from './inventoryCountsQueryOptions';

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

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

describe('inventory count query options', () => {
  it('keys the list by page and filters and unwraps the response', async () => {
    const input = { page: 2, size: 10, sort: ['createdAt,desc'] };
    const filter = {
      warehouseId: 3,
      status: INVENTORY_COUNT_STATUS.IN_PROGRESS,
    };
    const inventoryCounts = {
      content: [],
      page: { size: 10, number: 1, totalElements: 0, totalPages: 0 },
    };
    const fetchInventoryCounts = vi.fn(async () => ({
      ok: true as const,
      data: inventoryCounts,
    }));
    const options = inventoryCountsListQueryOptions(
      fetchInventoryCounts,
      input,
      filter
    );

    expect(
      inventoryCountsListQueryOptions(fetchInventoryCounts).queryKey
    ).toEqual(['inventory-counts', 'list', {}, {}]);
    expect(options.queryKey).toEqual([
      'inventory-counts',
      'list',
      input,
      filter,
    ]);
    await expect(createQueryClient().fetchQuery(options)).resolves.toEqual(
      inventoryCounts
    );
    expect(fetchInventoryCounts).toHaveBeenCalledWith(input, filter);
  });

  it('uses the inventory count id for detail queries', async () => {
    const fetchInventoryCount = vi.fn(async () => ({
      ok: true as const,
      data: inventoryCount,
    }));
    const options = inventoryCountQueryOptions(7, fetchInventoryCount);

    expect(options.queryKey).toEqual(['inventory-counts', 'detail', '7']);
    await expect(createQueryClient().fetchQuery(options)).resolves.toEqual(
      inventoryCount
    );
    expect(fetchInventoryCount).toHaveBeenCalledWith(7);
  });

  it('throws the normalized API error for both queries', async () => {
    const error = { status: 500, message: 'Could not load inventory counts.' };
    const fail = async () => ({ ok: false as const, error });

    await expect(
      createQueryClient().fetchQuery(inventoryCountsListQueryOptions(fail))
    ).rejects.toEqual(error);
    await expect(
      createQueryClient().fetchQuery(inventoryCountQueryOptions(7, fail))
    ).rejects.toEqual(error);
  });
});
