import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';

export const WAREHOUSE_STATUS = {
  ACTIVE: 'ACTIVE',
  DRAFT: 'DRAFT',
} as const;

// The warehouse summary only surfaces transfers that still need attention.
export const WAREHOUSE_TRANSFER_SUMMARY_STATUSES = [
  TRANSFER_STATUS.DRAFT,
  TRANSFER_STATUS.IN_TRANSIT,
  TRANSFER_STATUS.REJECTED,
] as const;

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

export const WAREHOUSE_LIST_MODE = {
  products: 'products',
  supplies: 'supplies',
  transfers: 'transfers',
} as const;

export const WAREHOUSE_LIST_MODE_SEARCH_PARAM = 'view';
