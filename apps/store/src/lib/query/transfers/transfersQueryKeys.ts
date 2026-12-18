import type {
  TransferEntryCount,
  TransferStatus,
} from '@/lib/domain/transfers/types';
import type { WarehouseTransferFilter } from '@/lib/domain/warehouses/types';
import type { PaginationSearchInput } from '@/lib/utils/url';

export const transfersQueryKeys = {
  list: ['transfers', 'list'] as const,
  listPage: (input?: PaginationSearchInput) =>
    [...transfersQueryKeys.list, input ?? {}] as const,
  // Warehouse lists share transfer-write invalidation with the global list.
  warehouseList: (warehouseId: string | number) =>
    [...transfersQueryKeys.list, 'warehouse', String(warehouseId)] as const,
  warehouseListPage: (
    warehouseId: string | number,
    input?: PaginationSearchInput,
    filter?: WarehouseTransferFilter
  ) =>
    [
      ...transfersQueryKeys.warehouseList(warehouseId),
      input ?? {},
      filter ?? {},
    ] as const,
  warehouseSummary: (
    warehouseId: string | number,
    statuses: readonly TransferStatus[]
  ) =>
    [
      ...transfersQueryKeys.warehouseList(warehouseId),
      'summary',
      [...statuses],
    ] as const,
  detail: (transferId: string | number) =>
    ['transfers', 'detail', String(transferId)] as const,
  lossPreview: (transferId: string | number, entries: TransferEntryCount[]) =>
    ['transfers', 'loss-preview', String(transferId), entries] as const,
  surplusPreview: (
    transferId: string | number,
    entries: TransferEntryCount[]
  ) => ['transfers', 'surplus-preview', String(transferId), entries] as const,
};
