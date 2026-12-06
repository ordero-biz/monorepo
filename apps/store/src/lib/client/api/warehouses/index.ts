'use client';

import { apiFetch } from '@ordero/api-client';
import type { Transfer, TransferStatus } from '@/lib/domain/transfers/types';
import { getWarehouseTransfersSummarySearch } from '@/lib/domain/warehouses/constants';
import type {
  Warehouse,
  WarehouseStatus,
  WarehouseStockItem,
  WarehouseSupply,
  WarehouseTransferSummary,
} from '@/lib/domain/warehouses/types';
import type { PaginatedResponse } from '@/lib/server/types';
import { tokenizePath } from '@/lib/utils/tokenizePath';
import {
  getPaginationSearch,
  type PaginationSearchInput,
} from '@/lib/utils/url';
import { CLIENT_BACKEND_PATHS } from '../path';

type WarehousesListResponse = PaginatedResponse<Warehouse>;

export type CreateWarehouseData = {
  name: string;
  address?: string | null;
  comment: string;
  status: WarehouseStatus;
};

export type UpdateWarehouseFieldData = Partial<CreateWarehouseData>;

export type UpdateWarehouseData = UpdateWarehouseFieldData & {
  warehouseId: string | number;
};

export const getWarehousesPath = (input?: PaginationSearchInput) =>
  `${CLIENT_BACKEND_PATHS.warehouses}?${getPaginationSearch(input)}`;

export const getWarehouses = (input?: PaginationSearchInput) =>
  apiFetch<WarehousesListResponse>(getWarehousesPath(input), {
    method: 'GET',
  });

export const getWarehouse = (warehouseId: string | number) =>
  apiFetch<Warehouse>(
    tokenizePath(CLIENT_BACKEND_PATHS.warehouse, { id: warehouseId }),
    {
      method: 'GET',
    }
  );

export const getWarehouseStockPath = (
  warehouseId: string | number,
  input?: PaginationSearchInput
) =>
  `${tokenizePath(CLIENT_BACKEND_PATHS.warehouseStock, { id: warehouseId })}?${getPaginationSearch(input)}`;

export const getWarehouseStock = (
  warehouseId: string | number,
  input?: PaginationSearchInput
) =>
  apiFetch<PaginatedResponse<WarehouseStockItem>>(
    getWarehouseStockPath(warehouseId, input),
    { method: 'GET' }
  );

export const createWarehouse = (input: CreateWarehouseData) =>
  apiFetch<Warehouse>(CLIENT_BACKEND_PATHS.warehouses, {
    method: 'POST',
    body: input,
  });

export const getWarehouseSuppliesPath = (
  warehouseId: string | number,
  input?: PaginationSearchInput
) =>
  `${tokenizePath(CLIENT_BACKEND_PATHS.warehouseSupplies, { id: warehouseId })}?${getPaginationSearch(input)}`;

export const getWarehouseSupplies = (
  warehouseId: string | number,
  input?: PaginationSearchInput
) =>
  apiFetch<PaginatedResponse<WarehouseSupply>>(
    getWarehouseSuppliesPath(warehouseId, input),
    { method: 'GET' }
  );

export const getWarehouseTransfersPath = (
  warehouseId: string | number,
  input?: PaginationSearchInput
) =>
  `${tokenizePath(CLIENT_BACKEND_PATHS.warehouseTransfers, { id: warehouseId })}?${getPaginationSearch(input)}`;

export const getWarehouseTransfers = (
  warehouseId: string | number,
  input?: PaginationSearchInput
) =>
  apiFetch<PaginatedResponse<Transfer>>(
    getWarehouseTransfersPath(warehouseId, input),
    { method: 'GET' }
  );

export const getWarehouseTransfersSummaryPath = (
  warehouseId: string | number,
  statuses: readonly TransferStatus[]
) =>
  `${tokenizePath(CLIENT_BACKEND_PATHS.warehouseTransfersSummary, { id: warehouseId })}?${getWarehouseTransfersSummarySearch(statuses)}`;

export const getWarehouseTransfersSummary = (
  warehouseId: string | number,
  statuses: readonly TransferStatus[]
) =>
  apiFetch<WarehouseTransferSummary>(
    getWarehouseTransfersSummaryPath(warehouseId, statuses),
    { method: 'GET' }
  );

export const updateWarehouse = ({
  warehouseId,
  ...input
}: UpdateWarehouseData) =>
  apiFetch<Warehouse>(
    tokenizePath(CLIENT_BACKEND_PATHS.warehouse, { id: warehouseId }),
    {
      method: 'PATCH',
      body: input,
    }
  );
