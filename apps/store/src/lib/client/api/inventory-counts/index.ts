'use client';

import { apiFetch } from '@ordero/api-client';
import type {
  InventoryCount,
  InventoryCountDetails,
  InventoryCountStatus,
  InventoryCountsListFilter,
} from '@/lib/domain/inventory-counts/types';
import { getInventoryCountsSearch } from '@/lib/domain/inventory-counts/url';
import type { PaginatedResponse } from '@/lib/server/types';
import { tokenizePath } from '@/lib/utils/tokenizePath';
import { getQuerySearch, type PaginationSearchInput } from '@/lib/utils/url';
import { CLIENT_BACKEND_PATHS } from '../path';

type InventoryCountsListResponse = PaginatedResponse<InventoryCount>;

export type InventoryCountEntryData = {
  productVariantId: number;
  /** Left out while the product is not counted yet. */
  actualQuantity?: number;
  surplusUnitPrice?: number | null;
  comment?: string | null;
};

export type CreateInventoryCountData = {
  warehouseId: number;
  inventoryCountNumber: string;
  // Completion has its own endpoint.
  status: Exclude<InventoryCountStatus, 'COMPLETED'>;
  comment?: string | null;
  inventoryCountEntries?: InventoryCountEntryData[];
};

// The warehouse cannot be changed after the count is created.
export type UpdateInventoryCountFieldData = Partial<
  Omit<CreateInventoryCountData, 'warehouseId'>
>;

export type InventoryCountVersionData = {
  inventoryCountId: string | number;
  expectedVersion: number;
};

export type UpdateInventoryCountData = UpdateInventoryCountFieldData &
  InventoryCountVersionData;

export const getInventoryCountsPath = (
  input?: PaginationSearchInput,
  filter?: InventoryCountsListFilter
) =>
  `${CLIENT_BACKEND_PATHS.inventoryCounts}?${getInventoryCountsSearch(input, filter)}`;

const getInventoryCountVersionSearch = ({
  inventoryCountId,
  expectedVersion,
}: InventoryCountVersionData) =>
  getQuerySearch({ id: inventoryCountId, expectedVersion });

export const getInventoryCounts = (
  input?: PaginationSearchInput,
  filter?: InventoryCountsListFilter
) =>
  apiFetch<InventoryCountsListResponse>(getInventoryCountsPath(input, filter), {
    method: 'GET',
  });

export const getInventoryCount = (inventoryCountId: string | number) =>
  apiFetch<InventoryCountDetails>(
    tokenizePath(CLIENT_BACKEND_PATHS.inventoryCount, { id: inventoryCountId }),
    { method: 'GET' }
  );

export const createInventoryCount = (input: CreateInventoryCountData) =>
  apiFetch<InventoryCountDetails>(CLIENT_BACKEND_PATHS.inventoryCounts, {
    method: 'POST',
    body: input,
  });

export const updateInventoryCount = ({
  inventoryCountId,
  ...input
}: UpdateInventoryCountData) =>
  apiFetch<InventoryCountDetails>(
    tokenizePath(CLIENT_BACKEND_PATHS.inventoryCount, { id: inventoryCountId }),
    {
      method: 'PATCH',
      body: input,
    }
  );

export const completeInventoryCount = (input: InventoryCountVersionData) =>
  apiFetch<InventoryCountDetails>(
    `${CLIENT_BACKEND_PATHS.inventoryCountComplete}?${getInventoryCountVersionSearch(input)}`,
    { method: 'POST' }
  );

export const deleteInventoryCount = (input: InventoryCountVersionData) =>
  apiFetch<void>(
    `${CLIENT_BACKEND_PATHS.inventoryCounts}?${getInventoryCountVersionSearch(input)}`,
    { method: 'DELETE' }
  );
