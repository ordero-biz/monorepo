import { getTransferStatus } from '@/lib/domain/transfers/url';
import {
  DEFAULT_PAGE,
  getPaginationSearch,
  getSearchParamValue,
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
  input?: PaginationSearchInput,
  filter?: WarehouseTransferFilter
) => {
  const searchParams = new URLSearchParams(getPaginationSearch(input));

  if (filter) {
    searchParams.set('status', filter.status);
  }

  return searchParams.toString();
};

// The incoming/outgoing endpoints require both a direction and a status.
export const getWarehouseTransferFilter = (
  searchParams: SearchParamsLike = {}
): WarehouseTransferFilter | undefined => {
  const rawDirection = getSearchParamValue(
    searchParams,
    WAREHOUSE_TRANSFER_DIRECTION_SEARCH_PARAM
  );
  const transferDirection = Object.values(WAREHOUSE_TRANSFER_DIRECTION).find(
    (item) => item === rawDirection
  );
  const transferStatus = getTransferStatus(
    getSearchParamValue(searchParams, WAREHOUSE_TRANSFER_STATUS_SEARCH_PARAM)
  );

  return transferDirection && transferStatus
    ? { direction: transferDirection, status: transferStatus }
    : undefined;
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
