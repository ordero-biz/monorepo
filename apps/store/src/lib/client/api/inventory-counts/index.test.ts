import { INVENTORY_COUNT_STATUS } from '@/lib/domain/inventory-counts/constants';
import type { InventoryCountDetails } from '@/lib/domain/inventory-counts/types';
import {
  completeInventoryCount,
  createInventoryCount,
  deleteInventoryCount,
  getInventoryCount,
  getInventoryCounts,
  getInventoryCountsPath,
  updateInventoryCount,
} from '.';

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

describe('inventory count client helpers', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds pageable search params with the warehouse and status filters', () => {
    expect(
      getInventoryCountsPath(
        { page: 2, size: 10, sort: ['createdAt,desc'] },
        { warehouseId: 3, status: INVENTORY_COUNT_STATUS.IN_PROGRESS }
      )
    ).toBe(
      '/api/backend/api/v1/inventory-counts?page=1&size=10&sort=createdAt%2Cdesc&warehouseId=3&status=IN_PROGRESS'
    );
  });

  it('gets inventory counts from the backend proxy', async () => {
    const response = {
      content: [],
      page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
    };
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify(response)));

    await expect(getInventoryCounts()).resolves.toEqual({
      ok: true,
      data: response,
    });
    expect(fetch).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-counts?page=0&size=10',
      expect.objectContaining({ cache: 'no-store', method: 'GET' })
    );
  });

  it('returns normalized failures', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          code: 'INVENTORY_COUNT_NOT_FOUND',
          message: 'Inventory count does not exist.',
        }),
        { status: 404 }
      )
    );

    await expect(getInventoryCount(7)).resolves.toMatchObject({
      ok: false,
      error: {
        code: 'INVENTORY_COUNT_NOT_FOUND',
        message: 'Inventory count does not exist.',
        status: 404,
      },
    });
  });

  it('gets an inventory count detail from the backend proxy', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify(inventoryCount))
    );

    await expect(getInventoryCount(7)).resolves.toEqual({
      ok: true,
      data: inventoryCount,
    });
    expect(fetch).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-counts/7',
      expect.objectContaining({ cache: 'no-store', method: 'GET' })
    );
  });

  it('creates an inventory count with its entries', async () => {
    const input = {
      warehouseId: 3,
      inventoryCountNumber: 'INV-007',
      status: INVENTORY_COUNT_STATUS.DRAFT,
      inventoryCountEntries: [{ productVariantId: 21, actualQuantity: 0 }],
    };
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify(inventoryCount))
    );

    await expect(createInventoryCount(input)).resolves.toMatchObject({
      ok: true,
    });
    expect(fetch).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-counts',
      expect.objectContaining({ method: 'POST', body: JSON.stringify(input) })
    );
  });

  it('patches the expected version without the id in the body', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify(inventoryCount))
    );

    await expect(
      updateInventoryCount({
        inventoryCountId: 7,
        expectedVersion: 1,
        comment: null,
      })
    ).resolves.toMatchObject({ ok: true });
    expect(fetch).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-counts/7',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ expectedVersion: 1, comment: null }),
      })
    );
  });

  it('completes an inventory count with the id and version in the query', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify(inventoryCount))
    );

    await expect(
      completeInventoryCount({ inventoryCountId: 7, expectedVersion: 0 })
    ).resolves.toMatchObject({ ok: true });
    expect(fetch).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-counts/complete?id=7&expectedVersion=0',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('deletes an inventory count with the id and version in the query', async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 200 }));

    await expect(
      deleteInventoryCount({ inventoryCountId: 7, expectedVersion: 2 })
    ).resolves.toMatchObject({ ok: true });
    expect(fetch).toHaveBeenCalledWith(
      '/api/backend/api/v1/inventory-counts?id=7&expectedVersion=2',
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
