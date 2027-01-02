import type { UnitOfMeasurement } from '@/lib/domain/units-of-measurement/types';
import type { WarehouseStatus } from '@/lib/domain/warehouses/types';
import type { INVENTORY_COUNT_STATUS } from './constants';

export type InventoryCountStatus =
  (typeof INVENTORY_COUNT_STATUS)[keyof typeof INVENTORY_COUNT_STATUS];

export type InventoryCountsListFilter = {
  warehouseId?: number;
  status?: InventoryCountStatus;
};

type InventoryCountWarehouseData = {
  id: number;
  name: string;
  status: WarehouseStatus;
};

export type InventoryCount = {
  id: number;
  warehouse: InventoryCountWarehouseData;
  inventoryCountNumber: string;
  status: InventoryCountStatus;
  comment: string | null;
  startedAt: string | null;
  startedBy: string | null;
  completedAt: string | null;
  completedBy: string | null;
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  version: number;
};

export type InventoryCountProductVariantSummary = {
  id: number;
  name: string;
  sku: string;
  barcode: string;
};

export type InventoryCountEntry = {
  id: number;
  productVariant: InventoryCountProductVariantSummary;
  unitOfMeasurement: UnitOfMeasurement;
  expectedQuantity: number;
  actualQuantity: number | null;
  /** Set only when more was counted than expected. */
  surplusUnitPrice: number | null;
  comment: string | null;
};

export type InventoryCountDetails = InventoryCount & {
  inventoryCountEntries: InventoryCountEntry[];
};
