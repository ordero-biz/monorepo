export const TRANSFER_SOURCE_WAREHOUSE_SEARCH_PARAM = 'sourceWarehouseId';

export const getTransferSourceWarehouseId = (
  value?: string | string[] | null
) => {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const warehouseId = Number(rawValue);

  return Number.isInteger(warehouseId) && warehouseId > 0
    ? warehouseId
    : undefined;
};

export const TRANSFER_STATUS = {
  DRAFT: 'DRAFT',
  IN_TRANSIT: 'IN_TRANSIT',
  REJECTED: 'REJECTED',
  COMPLETED: 'COMPLETED',
} as const;

export const TRANSFER_STATUS_LABELS = {
  [TRANSFER_STATUS.DRAFT]: 'Draft',
  [TRANSFER_STATUS.IN_TRANSIT]: 'In transit',
  [TRANSFER_STATUS.REJECTED]: 'Rejected',
  [TRANSFER_STATUS.COMPLETED]: 'Completed',
} as const;

export const getTransferStatus = (value?: string | string[] | null) => {
  const status = Array.isArray(value) ? value[0] : value;

  return Object.values(TRANSFER_STATUS).find((item) => item === status);
};
