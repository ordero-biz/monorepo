import { render, screen } from '@testing-library/react';
import { inventoryCountsQueryKeys } from '@/lib/query/inventory-counts/inventoryCountsQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import { getServerInventoryCounts } from '@/lib/server/api/inventory-counts';
import { getServerWarehouse } from '@/lib/server/api/warehouses';
import type { PaginationSearchInput } from '@/lib/utils/url';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import InventoryCountsPage from './page';

const inventoryCountsListViewMock = vi.hoisted(() => vi.fn());

vi.mock('@/features/inventory-counts', async () => ({
  ...(await vi.importActual<typeof import('@/features/inventory-counts')>(
    '@/features/inventory-counts'
  )),
  InventoryCountsListView: (props: {
    paginationInput?: PaginationSearchInput;
  }) => {
    inventoryCountsListViewMock(props);

    return <div>Inventory counts list view</div>;
  },
}));

vi.mock('@/lib/server/api/inventory-counts', () => ({
  getServerInventoryCounts: vi.fn(),
}));

vi.mock('@/lib/server/api/warehouses', () => ({
  getServerWarehouse: vi.fn(),
}));

const getServerInventoryCountsMock = vi.mocked(getServerInventoryCounts);
const getServerWarehouseMock = vi.mocked(getServerWarehouse);

const inventoryCounts = {
  content: [],
  page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
};

describe('InventoryCountsPage', () => {
  beforeEach(() => {
    getServerInventoryCountsMock.mockReset();
    getServerWarehouseMock.mockReset();
    inventoryCountsListViewMock.mockReset();
    getServerInventoryCountsMock.mockResolvedValue({
      ok: true,
      data: inventoryCounts,
    });
  });

  it('prefetches inventory counts and hydrates the query cache', async () => {
    const paginationInput = { page: 1, size: 10 };
    const queryClient = createTestQueryClient();

    render(await InventoryCountsPage(), {
      wrapper: createTestQueryProvider(queryClient),
    });

    expect(screen.getByText('Inventory counts list view')).toBeVisible();
    expect(getServerInventoryCountsMock).toHaveBeenCalledWith(
      paginationInput,
      undefined
    );
    expect(getServerWarehouseMock).not.toHaveBeenCalled();
    expect(inventoryCountsListViewMock).toHaveBeenCalledWith({
      paginationInput,
    });
    expect(
      queryClient.getQueryData(
        inventoryCountsQueryKeys.listPage(paginationInput)
      )
    ).toEqual(inventoryCounts);
  });

  it('prefetches the filtered page and the filter warehouse', async () => {
    const paginationInput = { page: 2, size: 25 };
    const filter = { warehouseId: 3, status: 'IN_PROGRESS' as const };
    const warehouse = {
      id: 3,
      name: 'Main warehouse',
      status: 'ACTIVE' as const,
      address: null,
      comment: '',
      phone: null,
      totalItemQuantity: 0,
      totalPrice: 0,
    };
    const queryClient = createTestQueryClient();
    getServerWarehouseMock.mockResolvedValue({ ok: true, data: warehouse });

    render(
      await InventoryCountsPage({
        searchParams: Promise.resolve({
          page: '2',
          size: '25',
          status: 'IN_PROGRESS',
          warehouseId: '3',
        }),
      }),
      { wrapper: createTestQueryProvider(queryClient) }
    );

    expect(getServerInventoryCountsMock).toHaveBeenCalledWith(
      paginationInput,
      filter
    );
    expect(
      queryClient.getQueryData(
        inventoryCountsQueryKeys.listPage(paginationInput, filter)
      )
    ).toEqual(inventoryCounts);
    expect(queryClient.getQueryData(warehousesQueryKeys.detail(3))).toEqual(
      warehouse
    );
  });
});
