import {
  WAREHOUSE_STATUS,
  WAREHOUSE_TRANSFER_SUMMARY_STATUSES,
} from '@/lib/domain/warehouses/constants';
import {
  createWarehouse,
  getWarehouse,
  getWarehouseStock,
  getWarehouseStockPath,
  getWarehouses,
  getWarehousesPath,
  getWarehouseTransfers,
  getWarehouseTransfersSummary,
  getWarehouseTransfersSummaryPath,
  updateWarehouse,
} from '.';

describe('warehouse client helpers', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('builds stock pagination with a zero-based backend page', () => {
    expect(getWarehouseStockPath(7)).toBe(
      '/api/backend/api/v1/warehouses/7/stock?page=0&size=10'
    );
    expect(
      getWarehouseStockPath(7, {
        page: 3,
        size: 25,
        sort: ['quantity,desc', 'totalPrice,asc'],
      })
    ).toBe(
      '/api/backend/api/v1/warehouses/7/stock?page=2&size=25&sort=quantity%2Cdesc&sort=totalPrice%2Casc'
    );
  });

  it('returns paginated warehouse stock through the authenticated proxy', async () => {
    const data = {
      content: [
        {
          productVariant: { id: 2, name: 'Shirt', sku: 'SH', barcode: '123' },
          unitOfMeasurement: { id: 1, name: 'Piece', status: 'ACTIVE' },
          quantity: 4,
          totalPrice: 12.5,
        },
      ],
      page: { number: 1, size: 10, totalElements: 11, totalPages: 2 },
    };
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify(data)));
    await expect(
      getWarehouseStock('7', { page: 2, size: 10 })
    ).resolves.toEqual({ ok: true, data });
    expect(fetch).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouses/7/stock?page=1&size=10',
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    );
  });

  it('returns normalized stock request errors', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ message: 'Stock unavailable.' }), {
        status: 503,
      })
    );
    await expect(getWarehouseStock(7)).resolves.toEqual({
      ok: false,
      error: { status: 503, message: 'Stock unavailable.' },
    });
  });

  it('builds warehouse pageable search params', () => {
    expect(
      getWarehousesPath({
        page: 2,
        size: 10,
        sort: ['name,asc', 'address,desc'],
      })
    ).toBe(
      '/api/backend/api/v1/warehouses?page=1&size=10&sort=name%2Casc&sort=address%2Cdesc'
    );
  });

  it('gets warehouses from the backend proxy on success', async () => {
    const fetchMock = vi.mocked(fetch);
    const warehouse = {
      phone: null,
      status: WAREHOUSE_STATUS.DRAFT,
      totalItemQuantity: 0,
      totalPrice: 0,
      id: 1,
      name: 'Main Warehouse',
      address: '123 Commerce Ave',
      comment: 'Primary stock location',
    };

    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          content: [warehouse],
          page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
        })
      )
    );

    await expect(getWarehouses()).resolves.toEqual({
      ok: true,
      data: {
        content: [warehouse],
        page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
      },
    });
  });

  it('gets a warehouse from the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    const warehouse = {
      phone: null,
      status: WAREHOUSE_STATUS.DRAFT,
      totalItemQuantity: 0,
      id: 1,
      name: 'Main Warehouse',
      address: '123 Commerce Ave',
      comment: 'Primary stock location',
      totalPrice: 4285,
    };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(warehouse)));

    await expect(getWarehouse(1)).resolves.toEqual({
      ok: true,
      data: warehouse,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouses/1',
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    );
  });

  it('posts a new warehouse through the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    const warehouse = {
      phone: null,
      status: WAREHOUSE_STATUS.DRAFT,
      totalItemQuantity: 0,
      totalPrice: 0,
      id: 1,
      name: 'Main Warehouse',
      address: '123 Commerce Ave',
      comment: 'Primary stock location',
    };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(warehouse)));

    await expect(
      createWarehouse({
        name: 'Main Warehouse',
        address: '123 Commerce Ave',
        comment: 'Primary stock location',
        status: WAREHOUSE_STATUS.ACTIVE,
      })
    ).resolves.toEqual({ ok: true, data: warehouse });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouses',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          name: 'Main Warehouse',
          address: '123 Commerce Ave',
          comment: 'Primary stock location',
          status: WAREHOUSE_STATUS.ACTIVE,
        }),
      })
    );
  });

  it('patches a warehouse through the backend proxy', async () => {
    const fetchMock = vi.mocked(fetch);
    const warehouse = {
      phone: null,
      status: WAREHOUSE_STATUS.DRAFT,
      totalItemQuantity: 0,
      totalPrice: 0,
      id: 1,
      name: 'Updated Warehouse',
      address: '124 Commerce Ave',
      comment: 'Updated stock location',
    };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(warehouse)));

    await expect(
      updateWarehouse({
        warehouseId: 1,
        name: 'Updated Warehouse',
        address: '124 Commerce Ave',
        comment: 'Updated stock location',
      })
    ).resolves.toEqual({ ok: true, data: warehouse });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouses/1',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({
          name: 'Updated Warehouse',
          address: '124 Commerce Ave',
          comment: 'Updated stock location',
        }),
      })
    );
  });

  it('sends null when clearing a warehouse address', async () => {
    const fetchMock = vi.mocked(fetch);
    const warehouse = {
      phone: null,
      status: WAREHOUSE_STATUS.DRAFT,
      totalItemQuantity: 0,
      totalPrice: 0,
      id: 1,
      name: 'Main Warehouse',
      address: null,
      comment: 'Primary stock location',
    };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(warehouse)));

    await expect(
      updateWarehouse({
        warehouseId: 1,
        address: null,
      })
    ).resolves.toEqual({ ok: true, data: warehouse });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouses/1',
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ address: null }),
      })
    );
  });

  it.each([
    'incoming',
    'outgoing',
  ] as const)('gets %s warehouse transfers using the status and pagination filter', async (direction) => {
    const data = {
      content: [],
      page: { number: 1, size: 25, totalElements: 0, totalPages: 0 },
    };
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify(data)));

    await expect(
      getWarehouseTransfers(
        7,
        { page: 2, size: 25 },
        { direction, status: 'DRAFT' }
      )
    ).resolves.toEqual({ ok: true, data });
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      `/api/backend/api/v1/warehouses/7/transfers/${direction}?page=1&size=25&status=DRAFT`,
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    );
  });

  it('gets warehouse transfer summary with repeated statuses params', async () => {
    const fetchMock = vi.mocked(fetch);
    const summary = {
      incoming: [{ status: 'IN_TRANSIT' as const, count: 2 }],
      outgoing: [{ status: 'DRAFT' as const, count: 1 }],
    };
    fetchMock.mockResolvedValue(new Response(JSON.stringify(summary)));

    expect(
      getWarehouseTransfersSummaryPath(7, WAREHOUSE_TRANSFER_SUMMARY_STATUSES)
    ).toBe(
      '/api/backend/api/v1/warehouses/7/transfers/summary?statuses=DRAFT&statuses=IN_TRANSIT&statuses=REJECTED'
    );

    await expect(
      getWarehouseTransfersSummary(7, WAREHOUSE_TRANSFER_SUMMARY_STATUSES)
    ).resolves.toEqual({ ok: true, data: summary });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/backend/api/v1/warehouses/7/transfers/summary?statuses=DRAFT&statuses=IN_TRANSIT&statuses=REJECTED',
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    );
  });
});
