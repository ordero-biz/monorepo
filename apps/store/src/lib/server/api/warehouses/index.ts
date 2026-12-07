import type { ApiResult } from '@ordero/api-types';
import {
  AUTH_TOKEN_COOKIE_NAME,
  parseBackendResponseData,
} from '@ordero/next-api/server';
import { cookies } from 'next/headers';
import type { Transfer, TransferStatus } from '@/lib/domain/transfers/types';
import { WAREHOUSE_TRANSFER_DIRECTION } from '@/lib/domain/warehouses/constants';
import type {
  Warehouse,
  WarehouseStockItem,
  WarehouseSupply,
  WarehouseTransferFilter,
  WarehouseTransferSummary,
} from '@/lib/domain/warehouses/types';
import { getWarehouseTransfersSearch } from '@/lib/domain/warehouses/url';
import { BACKEND_WAREHOUSE_PATHS } from '@/lib/server/api/path';
import { fetchBackendResponse } from '@/lib/server/fetch';
import type { PaginatedResponse } from '@/lib/server/types';
import { tokenizePath } from '@/lib/utils/tokenizePath';
import {
  getPaginationSearch,
  getQuerySearch,
  type PaginationSearchInput,
} from '@/lib/utils/url';

const getServerToken = async () =>
  (await cookies()).get(AUTH_TOKEN_COOKIE_NAME)?.value;

const fetchWarehouseResource = async <T>(
  path: string,
  search?: string
): Promise<ApiResult<T>> => {
  const token = await getServerToken();

  if (!token) {
    return {
      ok: false,
      error: {
        status: 401,
        message: 'Authentication required.',
      },
    };
  }

  const result = await fetchBackendResponse({
    path,
    search,
    token,
    init: {
      method: 'GET',
    },
  });

  if (!result.ok) {
    return result;
  }

  return {
    ok: true,
    data: await parseBackendResponseData<T>(result.data),
  };
};

export const getServerWarehouses = (input?: PaginationSearchInput) =>
  fetchWarehouseResource<PaginatedResponse<Warehouse>>(
    BACKEND_WAREHOUSE_PATHS.warehouses,
    getPaginationSearch(input)
  );

export const getServerWarehouse = (warehouseId: string | number) =>
  fetchWarehouseResource<Warehouse>(
    tokenizePath(BACKEND_WAREHOUSE_PATHS.warehouse, { id: warehouseId })
  );

export const getServerWarehouseStock = (
  warehouseId: string | number,
  input?: PaginationSearchInput
) =>
  fetchWarehouseResource<PaginatedResponse<WarehouseStockItem>>(
    tokenizePath(BACKEND_WAREHOUSE_PATHS.warehouseStock, { id: warehouseId }),
    getPaginationSearch(input)
  );

export const getServerWarehouseSupplies = (
  warehouseId: string | number,
  input?: PaginationSearchInput
) =>
  fetchWarehouseResource<PaginatedResponse<WarehouseSupply>>(
    tokenizePath(BACKEND_WAREHOUSE_PATHS.warehouseSupplies, {
      id: warehouseId,
    }),
    getPaginationSearch(input)
  );

const warehouseTransfersPaths = {
  [WAREHOUSE_TRANSFER_DIRECTION.incoming]:
    BACKEND_WAREHOUSE_PATHS.warehouseIncomingTransfers,
  [WAREHOUSE_TRANSFER_DIRECTION.outgoing]:
    BACKEND_WAREHOUSE_PATHS.warehouseOutgoingTransfers,
} as const;

export const getServerWarehouseTransfers = (
  warehouseId: string | number,
  input?: PaginationSearchInput,
  filter?: WarehouseTransferFilter
) =>
  fetchWarehouseResource<PaginatedResponse<Transfer>>(
    tokenizePath(
      filter
        ? warehouseTransfersPaths[filter.direction]
        : BACKEND_WAREHOUSE_PATHS.warehouseTransfers,
      { id: warehouseId }
    ),
    getWarehouseTransfersSearch(input, filter)
  );

export const getServerWarehouseTransfersSummary = (
  warehouseId: string | number,
  statuses: readonly TransferStatus[]
) =>
  fetchWarehouseResource<WarehouseTransferSummary>(
    tokenizePath(BACKEND_WAREHOUSE_PATHS.warehouseTransfersSummary, {
      id: warehouseId,
    }),
    getQuerySearch({ statuses })
  );
