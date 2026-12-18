import type { UnitOfMeasurement } from '@/lib/domain/units-of-measurement/types';
import type { WarehouseStatus } from '@/lib/domain/warehouses/types';
import type { SURPLUS_STATUS } from './constants';

export type SurplusStatus =
  (typeof SURPLUS_STATUS)[keyof typeof SURPLUS_STATUS];

type SurplusWarehouseData = {
  id: number;
  name: string;
  status: WarehouseStatus;
};

export type Surplus = {
  id: number;
  warehouse: SurplusWarehouseData;
  warehouseTransferId: number | null;
  surplusNumber: string;
  status: SurplusStatus;
  comment: string | null;
  totalPrice: number;
  completedAt: string | null;
  completedBy: string | null;
  createdAt: string;
};

export type SurplusProductVariantSummary = {
  id: number;
  name: string;
  sku: string;
  barcode: string;
};

export type SurplusEntry = {
  id: number;
  productVariant: SurplusProductVariantSummary;
  unitOfMeasurement: UnitOfMeasurement;
  quantity: number;
  unitCost: number;
  comment: string | null;
};

export type SurplusDetails = Surplus & {
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  surplusEntries: SurplusEntry[];
  version: number;
};
