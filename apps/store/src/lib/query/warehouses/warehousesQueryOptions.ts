import type { ApiResult } from '@ordero/api-types';
import { queryOptions } from '@tanstack/react-query';
import type { Transfer, TransferStatus } from '@/lib/domain/transfers/types';
import type {
  Warehouse,
  WarehouseStockItem,
  WarehouseSupply,
  WarehouseTransferFilter,
  WarehouseTransferSummary,
} from '@/lib/domain/warehouses/types';
import type { PaginatedResponse } from '@/lib/server/types';
import type { PaginationSearchInput } from '@/lib/utils/url';
import { suppliesQueryKeys } from '../supplies/suppliesQueryKeys';
import { transfersQueryKeys } from '../transfers/transfersQueryKeys';
import { warehousesQueryKeys } from './warehousesQueryKeys';

type WarehouseSuppliesQueryOptionsArgs = {
  warehouseId: string | number;
  fetchWarehouseSupplies: (
    warehouseId: string | number,
    input?: PaginationSearchInput
  ) => Promise<ApiResult<PaginatedResponse<WarehouseSupply>>>;
  input?: PaginationSearchInput;
};

type WarehouseTransfersQueryOptionsArgs = {
  warehouseId: string | number;
  fetchWarehouseTransfers: (
    warehouseId: string | number,
    input?: PaginationSearchInput,
    filter?: WarehouseTransferFilter
  ) => Promise<ApiResult<PaginatedResponse<Transfer>>>;
  input?: PaginationSearchInput;
  filter?: WarehouseTransferFilter;
};

type WarehouseTransfersSummaryQueryOptionsArgs = {
  warehouseId: string | number;
  fetchWarehouseTransfersSummary: (
    warehouseId: string | number,
    statuses: readonly TransferStatus[]
  ) => Promise<ApiResult<WarehouseTransferSummary>>;
  statuses: readonly TransferStatus[];
};

type WarehousesFetcher = (
  input?: PaginationSearchInput
) => Promise<ApiResult<PaginatedResponse<Warehouse>>>;

type WarehouseFetcher = (
  warehouseId: string | number
) => Promise<ApiResult<Warehouse>>;

type WarehouseStockFetcher = (
  warehouseId: string | number,
  input?: PaginationSearchInput
) => Promise<ApiResult<PaginatedResponse<WarehouseStockItem>>>;

type WarehouseStockQueryOptionsArgs = {
  warehouseId: string | number;
  fetchWarehouseStock: WarehouseStockFetcher;
  input?: PaginationSearchInput;
};

const unwrapApiResult = async <T>(request: Promise<ApiResult<T>>) => {
  const result = await request;

  if (!result.ok) {
    throw result.error;
  }

  return result.data;
};

export const warehousesListQueryOptions = (
  fetchWarehouses: WarehousesFetcher,
  input?: PaginationSearchInput
) =>
  queryOptions({
    queryKey: warehousesQueryKeys.listPage(input),
    queryFn: () => unwrapApiResult(fetchWarehouses(input)),
  });

export const warehouseQueryOptions = (
  warehouseId: string | number,
  fetchWarehouse: WarehouseFetcher
) =>
  queryOptions({
    queryKey: warehousesQueryKeys.detail(warehouseId),
    queryFn: () => unwrapApiResult(fetchWarehouse(warehouseId)),
  });

export const warehouseStockQueryOptions = ({
  warehouseId,
  fetchWarehouseStock,
  input,
}: WarehouseStockQueryOptionsArgs) =>
  queryOptions({
    queryKey: warehousesQueryKeys.stockPage(warehouseId, input),
    queryFn: () => unwrapApiResult(fetchWarehouseStock(warehouseId, input)),
  });

export const warehouseSuppliesQueryOptions = ({
  warehouseId,
  fetchWarehouseSupplies,
  input,
}: WarehouseSuppliesQueryOptionsArgs) =>
  queryOptions({
    queryKey: suppliesQueryKeys.warehouseListPage(warehouseId, input),
    queryFn: () => unwrapApiResult(fetchWarehouseSupplies(warehouseId, input)),
  });

export const warehouseTransfersQueryOptions = ({
  warehouseId,
  fetchWarehouseTransfers,
  input,
  filter,
}: WarehouseTransfersQueryOptionsArgs) =>
  queryOptions({
    queryKey: transfersQueryKeys.warehouseListPage(warehouseId, input, filter),
    queryFn: () =>
      unwrapApiResult(fetchWarehouseTransfers(warehouseId, input, filter)),
  });

export const warehouseTransfersSummaryQueryOptions = ({
  warehouseId,
  fetchWarehouseTransfersSummary,
  statuses,
}: WarehouseTransfersSummaryQueryOptionsArgs) =>
  queryOptions({
    queryKey: transfersQueryKeys.warehouseSummary(warehouseId, statuses),
    queryFn: () =>
      unwrapApiResult(fetchWarehouseTransfersSummary(warehouseId, statuses)),
  });
