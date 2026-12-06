import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';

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
