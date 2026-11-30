import {
  getTransferStatus,
  TRANSFER_STATUS,
} from '@/lib/domain/transfers/constants';
import type { TransferStatus } from '@/lib/domain/transfers/types';
import {
  getPaginationSearch,
  type PaginationSearchInput,
} from '@/lib/utils/url';
import type { WarehouseTransferFilter } from './types';

export const WAREHOUSE_STATUS = {
  ACTIVE: 'ACTIVE',
  DRAFT: 'DRAFT',
} as const;

// The warehouse summary only surfaces transfers that still need attention.
export const WAREHOUSE_TRANSFER_SUMMARY_STATUSES = [
  TRANSFER_STATUS.IN_TRANSIT,
  TRANSFER_STATUS.REJECTED,
  TRANSFER_STATUS.DRAFT,
] as const;

export const getWarehouseTransfersSummarySearch = (
  statuses: readonly TransferStatus[]
) => {
  const searchParams = new URLSearchParams();

  statuses.forEach((status) => {
    searchParams.append('statuses', status);
  });

  return searchParams.toString();
};

export const WAREHOUSE_TRANSFER_DIRECTION = {
  incoming: 'incoming',
  outgoing: 'outgoing',
} as const;

export const WAREHOUSE_TRANSFER_DIRECTION_LABELS = {
  [WAREHOUSE_TRANSFER_DIRECTION.incoming]: 'Incoming',
  [WAREHOUSE_TRANSFER_DIRECTION.outgoing]: 'Outgoing',
} as const;

export const WAREHOUSE_TRANSFER_DIRECTION_SEARCH_PARAM = 'direction';
export const WAREHOUSE_TRANSFER_STATUS_SEARCH_PARAM = 'status';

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

export const WAREHOUSE_LIST_MODE = {
  products: 'products',
  supplies: 'supplies',
  transfers: 'transfers',
} as const;

export const WAREHOUSE_LIST_MODE_SEARCH_PARAM = 'view';

export const getWarehouseListMode = (value?: string | string[] | null) => {
  const listMode = Array.isArray(value) ? value[0] : value;

  return (
    Object.values(WAREHOUSE_LIST_MODE).find((mode) => mode === listMode) ??
    WAREHOUSE_LIST_MODE.products
  );
};
