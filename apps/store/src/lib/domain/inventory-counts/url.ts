import {
  DEFAULT_PAGE,
  getEnumSearchParam,
  getIntegerSearchParam,
  getQuerySearch,
  type PaginationSearchInput,
  type SearchParamsLike,
} from '@/lib/utils/url';
import {
  INVENTORY_COUNT_STATUS,
  INVENTORY_COUNTS_STATUS_SEARCH_PARAM,
  INVENTORY_COUNTS_WAREHOUSE_SEARCH_PARAM,
} from './constants';
import type { InventoryCountsListFilter } from './types';

export const getInventoryCountsListFilter = (
  searchParams: SearchParamsLike = {}
): InventoryCountsListFilter | undefined => {
  const warehouseId = getIntegerSearchParam(
    searchParams,
    INVENTORY_COUNTS_WAREHOUSE_SEARCH_PARAM,
    1
  );
  const status = getEnumSearchParam(
    searchParams,
    INVENTORY_COUNTS_STATUS_SEARCH_PARAM,
    Object.values(INVENTORY_COUNT_STATUS)
  );

  if (!warehouseId && !status) {
    return undefined;
  }

  return {
    ...(warehouseId ? { warehouseId } : {}),
    ...(status ? { status } : {}),
  };
};

export const getInventoryCountsSearch = (
  {
    page = DEFAULT_PAGE.page,
    size = DEFAULT_PAGE.size,
    sort,
  }: PaginationSearchInput = {},
  filter?: InventoryCountsListFilter
) =>
  getQuerySearch({
    page: Math.max(0, page - 1),
    size,
    sort,
    [INVENTORY_COUNTS_WAREHOUSE_SEARCH_PARAM]: filter?.warehouseId,
    [INVENTORY_COUNTS_STATUS_SEARCH_PARAM]: filter?.status,
  });
