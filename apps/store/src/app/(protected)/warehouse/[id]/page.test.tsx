import { render, screen } from '@testing-library/react';
import {
  WAREHOUSE_STATUS,
  WAREHOUSE_TRANSFER_SUMMARY_STATUSES,
} from '@/lib/domain/warehouses/constants';
import { suppliesQueryKeys } from '@/lib/query/supplies/suppliesQueryKeys';
import { transfersQueryKeys } from '@/lib/query/transfers/transfersQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import {
  getServerWarehouse,
  getServerWarehouseStock,
  getServerWarehouseSupplies,
  getServerWarehouseTransfers,
  getServerWarehouseTransfersSummary,
} from '@/lib/server/api/warehouses';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import WarehouseDetailPage from './page';

vi.mock('@/features/warehouses', async () => ({
  ...(await vi.importActual<typeof import('@/features/warehouses')>(
    '@/features/warehouses'
  )),
  WarehouseDetail: ({ warehouseId }: { warehouseId: string }) => (
    <div>Warehouse detail {warehouseId}</div>
  ),
}));

vi.mock('@/lib/server/api/warehouses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/server/api/warehouses')>(
    '@/lib/server/api/warehouses'
  )),
  getServerWarehouse: vi.fn(),
  getServerWarehouseStock: vi.fn(),
  getServerWarehouseSupplies: vi.fn(),
  getServerWarehouseTransfers: vi.fn(),
  getServerWarehouseTransfersSummary: vi.fn(),
}));

const getServerWarehouseMock = vi.mocked(getServerWarehouse);

describe('WarehouseDetailPage', () => {
  beforeEach(() => {
    getServerWarehouseMock.mockReset();
    vi.mocked(getServerWarehouseSupplies).mockReset();
    vi.mocked(getServerWarehouseTransfers).mockReset();
    vi.mocked(getServerWarehouseTransfersSummary).mockReset();
    vi.mocked(getServerWarehouseStock).mockReset();
    vi.mocked(getServerWarehouseStock).mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { number: 1, size: 25, totalElements: 0, totalPages: 0 },
      },
    });
  });

  it('prefetches warehouse details and hydrates the query cache', async () => {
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
    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);

    getServerWarehouseMock.mockResolvedValue({ ok: true, data: warehouse });

    render(
      await WarehouseDetailPage({
        params: Promise.resolve({ id: '1' }),
        searchParams: Promise.resolve({ page: '2', size: '25' }),
      }),
      { wrapper: TestQueryProvider }
    );

    expect(screen.getByText('Warehouse detail 1')).toBeVisible();
    expect(getServerWarehouseMock).toHaveBeenCalledWith('1');
    expect(getServerWarehouseStock).toHaveBeenCalledWith('1', {
      page: 2,
      size: 25,
    });
    expect(
      queryClient.getQueryData(
        warehousesQueryKeys.stockPage('1', { page: 2, size: 25 })
      )
    ).toEqual({
      content: [],
      page: { number: 1, size: 25, totalElements: 0, totalPages: 0 },
    });
    expect(queryClient.getQueryData(warehousesQueryKeys.detail('1'))).toEqual(
      warehouse
    );
    expect(getServerWarehouseTransfersSummary).not.toHaveBeenCalled();
  });
  it('prefetches supplies instead of stock when the supplies view is requested', async () => {
    const data = {
      content: [],
      page: { number: 1, size: 25, totalElements: 0, totalPages: 0 },
    };
    getServerWarehouseMock.mockResolvedValue({
      ok: false,
      error: { status: 503, message: 'Unavailable' },
    });
    vi.mocked(getServerWarehouseSupplies).mockResolvedValue({ ok: true, data });
    const queryClient = createTestQueryClient();
    render(
      await WarehouseDetailPage({
        params: Promise.resolve({ id: '7' }),
        searchParams: Promise.resolve({
          view: 'supplies',
          page: '2',
          size: '25',
        }),
      }),
      { wrapper: createTestQueryProvider(queryClient) }
    );
    expect(getServerWarehouseSupplies).toHaveBeenCalledExactlyOnceWith('7', {
      page: 2,
      size: 25,
    });
    expect(getServerWarehouseStock).not.toHaveBeenCalled();
    expect(
      queryClient.getQueryData(
        suppliesQueryKeys.warehouseListPage('7', { page: 2, size: 25 })
      )
    ).toEqual(data);
  });

  it('prefetches transfers instead of stock when the transfers view is requested', async () => {
    const data = {
      content: [],
      page: { number: 1, size: 25, totalElements: 0, totalPages: 0 },
    };
    const summary = {
      incoming: [{ status: 'IN_TRANSIT' as const, count: 2 }],
      outgoing: [{ status: 'DRAFT' as const, count: 1 }],
    };
    getServerWarehouseMock.mockResolvedValue({
      ok: false,
      error: { status: 503, message: 'Unavailable' },
    });
    vi.mocked(getServerWarehouseTransfers).mockResolvedValue({
      ok: true,
      data,
    });
    vi.mocked(getServerWarehouseTransfersSummary).mockResolvedValue({
      ok: true,
      data: summary,
    });
    const queryClient = createTestQueryClient();
    render(
      await WarehouseDetailPage({
        params: Promise.resolve({ id: '7' }),
        searchParams: Promise.resolve({
          view: 'transfers',
          page: '2',
          size: '25',
        }),
      }),
      { wrapper: createTestQueryProvider(queryClient) }
    );
    expect(getServerWarehouseTransfers).toHaveBeenCalledExactlyOnceWith(
      '7',
      { page: 2, size: 25 },
      undefined
    );
    expect(getServerWarehouseTransfersSummary).toHaveBeenCalledExactlyOnceWith(
      '7',
      WAREHOUSE_TRANSFER_SUMMARY_STATUSES
    );
    expect(getServerWarehouseStock).not.toHaveBeenCalled();
    expect(getServerWarehouseSupplies).not.toHaveBeenCalled();
    expect(
      queryClient.getQueryData(
        transfersQueryKeys.warehouseListPage('7', { page: 2, size: 25 })
      )
    ).toEqual(data);
    expect(
      queryClient.getQueryData(
        transfersQueryKeys.warehouseSummary(
          '7',
          WAREHOUSE_TRANSFER_SUMMARY_STATUSES
        )
      )
    ).toEqual(summary);
  });

  it('prefetches filtered transfers when a summary filter is in the URL', async () => {
    const data = {
      content: [],
      page: { number: 0, size: 10, totalElements: 0, totalPages: 0 },
    };
    const filter = { direction: 'outgoing', status: 'DRAFT' } as const;
    getServerWarehouseMock.mockResolvedValue({
      ok: false,
      error: { status: 503, message: 'Unavailable' },
    });
    vi.mocked(getServerWarehouseTransfers).mockResolvedValue({
      ok: true,
      data,
    });
    vi.mocked(getServerWarehouseTransfersSummary).mockResolvedValue({
      ok: true,
      data: {},
    });
    const queryClient = createTestQueryClient();
    render(
      await WarehouseDetailPage({
        params: Promise.resolve({ id: '7' }),
        searchParams: Promise.resolve({
          view: 'transfers',
          direction: 'outgoing',
          status: 'DRAFT',
        }),
      }),
      { wrapper: createTestQueryProvider(queryClient) }
    );
    expect(getServerWarehouseTransfers).toHaveBeenCalledExactlyOnceWith(
      '7',
      { page: 1, size: 10 },
      filter
    );
    expect(
      queryClient.getQueryData(
        transfersQueryKeys.warehouseListPage('7', { page: 1, size: 10 }, filter)
      )
    ).toEqual(data);
  });
});
