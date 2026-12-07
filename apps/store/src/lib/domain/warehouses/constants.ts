import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import { SORT_SEARCH_PARAM } from '@/lib/utils/url';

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

// List-scoped params that do not carry over when switching warehouse tabs.
export const WAREHOUSE_LIST_SCOPED_SEARCH_PARAMS = [
  SORT_SEARCH_PARAM,
  WAREHOUSE_TRANSFER_DIRECTION_SEARCH_PARAM,
  WAREHOUSE_TRANSFER_STATUS_SEARCH_PARAM,
] as const;
