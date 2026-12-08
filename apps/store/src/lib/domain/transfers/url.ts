import { TRANSFER_STATUS } from './constants';

export const getTransferSourceWarehouseId = (
  value?: string | string[] | null
) => {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const warehouseId = Number(rawValue);

  return Number.isInteger(warehouseId) && warehouseId > 0
    ? warehouseId
    : undefined;
};

export const getTransferStatus = (value?: string | string[] | null) => {
  const status = Array.isArray(value) ? value[0] : value;

  return Object.values(TRANSFER_STATUS).find((item) => item === status);
};
