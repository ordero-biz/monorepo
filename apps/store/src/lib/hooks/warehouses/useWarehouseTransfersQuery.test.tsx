import { renderHook, waitFor } from '@testing-library/react';
import { getWarehouseTransfers } from '@/lib/client/api/warehouses';
import type { WarehouseTransferFilter } from '@/lib/domain/warehouses/types';
import type { PaginationSearchInput } from '@/lib/utils/url';
import {
  createTestQueryClient,
  createTestQueryProvider,
} from '@/test/prepareSetup';
import { useWarehouseTransfersQuery } from './useWarehouseTransfersQuery';

vi.mock('@/lib/client/api/warehouses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/warehouses')>(
    '@/lib/client/api/warehouses'
  )),
  getWarehouseTransfers: vi.fn(),
}));

const getWarehouseTransfersMock = vi.mocked(getWarehouseTransfers);

const createTransfersPage = (id: number, number = 0) => ({
  ok: true as const,
  data: {
    content: [
      {
        id,
        transferNumber: `TR-${id}`,
        status: 'IN_TRANSIT' as const,
        comment: null,
        dispatchedAt: null,
        completedAt: null,
        createdAt: '2026-07-01T10:00:00.000Z',
        version: 1,
        sourceWarehouse: {
          id: 1,
          code: 'WH-1',
          name: 'Source',
          status: 'ACTIVE' as const,
        },
        destinationWarehouse: {
          id: 2,
          code: 'WH-2',
          name: 'Target',
          status: 'ACTIVE' as const,
        },
      },
    ],
    page: { size: 10, number, totalElements: 2, totalPages: 2 },
  },
});

describe('useWarehouseTransfersQuery', () => {
  beforeEach(() => {
    getWarehouseTransfersMock.mockReset();
  });

  it('keeps previous rows only while paging within the same warehouse and filter', async () => {
    const incomingFilter: WarehouseTransferFilter = {
      direction: 'incoming',
      status: 'IN_TRANSIT',
    };
    const outgoingFilter: WarehouseTransferFilter = {
      direction: 'outgoing',
      status: 'IN_TRANSIT',
    };

    getWarehouseTransfersMock
      .mockResolvedValueOnce(createTransfersPage(1, 0))
      .mockReturnValueOnce(new Promise(() => {}))
      .mockReturnValueOnce(new Promise(() => {}));

    const queryClient = createTestQueryClient();
    const TestQueryProvider = createTestQueryProvider(queryClient);
    const { rerender, result } = renderHook(
      ({
        filter,
        input,
        warehouseId,
      }: {
        filter?: WarehouseTransferFilter;
        input?: PaginationSearchInput;
        warehouseId: string;
      }) => useWarehouseTransfersQuery(warehouseId, input, filter),
      {
        initialProps: {
          filter: incomingFilter,
          input: { page: 1, size: 10 },
          warehouseId: '1',
        },
        wrapper: TestQueryProvider,
      }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    // Pagination keeps previous data visible as placeholder data.
    rerender({
      filter: incomingFilter,
      input: { page: 2, size: 10 },
      warehouseId: '1',
    });

    expect(result.current.isPlaceholderData).toBe(true);
    expect(result.current.data?.content[0]?.id).toBe(1);

    // Changing the filter clears previous data so old rows never show under the new filter.
    rerender({
      filter: outgoingFilter,
      input: { page: 1, size: 10 },
      warehouseId: '1',
    });

    expect(result.current.isPlaceholderData).toBe(false);
    expect(result.current.isPending).toBe(true);
    expect(result.current.data).toBeUndefined();
  });
});
