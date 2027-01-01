import type { ApiResult } from '@ordero/api-types';
import { queryOptions } from '@tanstack/react-query';
import type {
  InventoryCount,
  InventoryCountDetails,
  InventoryCountsListFilter,
} from '@/lib/domain/inventory-counts/types';
import type { PaginatedResponse } from '@/lib/server/types';
import type { PaginationSearchInput } from '@/lib/utils/url';
import { inventoryCountsQueryKeys } from './inventoryCountsQueryKeys';

type InventoryCountsFetcher = (
  input?: PaginationSearchInput,
  filter?: InventoryCountsListFilter
) => Promise<ApiResult<PaginatedResponse<InventoryCount>>>;

type InventoryCountFetcher = (
  inventoryCountId: string | number
) => Promise<ApiResult<InventoryCountDetails>>;

const unwrapApiResult = async <T>(request: Promise<ApiResult<T>>) => {
  const result = await request;

  if (!result.ok) {
    throw result.error;
  }

  return result.data;
};

export const inventoryCountsListQueryOptions = (
  fetchInventoryCounts: InventoryCountsFetcher,
  input?: PaginationSearchInput,
  filter?: InventoryCountsListFilter
) =>
  queryOptions({
    queryKey: inventoryCountsQueryKeys.listPage(input, filter),
    queryFn: () => unwrapApiResult(fetchInventoryCounts(input, filter)),
  });

export const inventoryCountQueryOptions = (
  inventoryCountId: string | number,
  fetchInventoryCount: InventoryCountFetcher
) =>
  queryOptions({
    queryKey: inventoryCountsQueryKeys.detail(inventoryCountId),
    queryFn: () => unwrapApiResult(fetchInventoryCount(inventoryCountId)),
    refetchOnWindowFocus: 'always',
  });
