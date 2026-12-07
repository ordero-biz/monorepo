import { getTransferStatus } from '@/lib/domain/transfers/constants';
import {
  getPaginationSearch,
  type PaginationSearchInput,
} from '@/lib/utils/url';
import { WAREHOUSE_LIST_MODE, WAREHOUSE_TRANSFER_DIRECTION } from './constants';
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
  direction?: string | string[] | null,
  status?: string | string[] | null
): WarehouseTransferFilter | undefined => {
  const rawDirection = Array.isArray(direction) ? direction[0] : direction;
  const transferDirection = Object.values(WAREHOUSE_TRANSFER_DIRECTION).find(
    (item) => item === rawDirection
  );
  const transferStatus = getTransferStatus(status);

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
