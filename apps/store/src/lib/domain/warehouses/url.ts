import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import {
  DEFAULT_PAGE,
  getEnumSearchParam,
  getQuerySearch,
  type PaginationSearchInput,
  type SearchParamsLike,
} from '@/lib/utils/url';
import {
  WAREHOUSE_LIST_MODE,
  WAREHOUSE_LIST_MODE_SEARCH_PARAM,
  WAREHOUSE_LIST_SCOPED_SEARCH_PARAMS,
  WAREHOUSE_TRANSFER_DIRECTION,
  WAREHOUSE_TRANSFER_DIRECTION_SEARCH_PARAM,
  WAREHOUSE_TRANSFER_STATUS_SEARCH_PARAM,
} from './constants';
import type { WarehouseTransferFilter } from './types';

export const getWarehouseTransfersSearch = (
  {
    page = DEFAULT_PAGE.page,
    size = DEFAULT_PAGE.size,
    sort,
  }: PaginationSearchInput = {},
  filter?: WarehouseTransferFilter
) =>
  getQuerySearch({
    page: Math.max(0, page - 1),
    size,
    sort,
    [WAREHOUSE_TRANSFER_STATUS_SEARCH_PARAM]: filter?.status,
  });

// The incoming/outgoing endpoints require both a direction and a status.
export const getWarehouseTransferFilter = (
  searchParams: SearchParamsLike = {}
): WarehouseTransferFilter | undefined => {
  const direction = getEnumSearchParam(
    searchParams,
    WAREHOUSE_TRANSFER_DIRECTION_SEARCH_PARAM,
    Object.values(WAREHOUSE_TRANSFER_DIRECTION)
  );
  const status = getEnumSearchParam(
    searchParams,
    WAREHOUSE_TRANSFER_STATUS_SEARCH_PARAM,
    Object.values(TRANSFER_STATUS)
  );

  return direction && status ? { direction, status } : undefined;
};

export const getWarehouseListMode = (value?: string | string[] | null) => {
  const listMode = Array.isArray(value) ? value[0] : value;

  return (
    Object.values(WAREHOUSE_LIST_MODE).find((mode) => mode === listMode) ??
    WAREHOUSE_LIST_MODE.products
  );
};

export const getWarehouseListSwitchSearchQuery = (
  searchParams: Pick<URLSearchParams, 'toString'>,
  nextListMode: string
) => {
  const nextSearchParams = new URLSearchParams(searchParams.toString());
  nextSearchParams.set(WAREHOUSE_LIST_MODE_SEARCH_PARAM, nextListMode);
  nextSearchParams.set('page', String(DEFAULT_PAGE.page));

  for (const key of WAREHOUSE_LIST_SCOPED_SEARCH_PARAMS) {
    nextSearchParams.delete(key);
  }

  return nextSearchParams.toString();
};
