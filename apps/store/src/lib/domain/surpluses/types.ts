import type { TransferReference } from '@/lib/domain/transfers/types';
import type { UnitOfMeasurement } from '@/lib/domain/units-of-measurement/types';
import type { WarehouseStatus } from '@/lib/domain/warehouses/types';
import type { SURPLUS_STATUS, SURPLUS_TYPE } from './constants';

export type SurplusStatus =
  (typeof SURPLUS_STATUS)[keyof typeof SURPLUS_STATUS];

export type SurplusType = (typeof SURPLUS_TYPE)[keyof typeof SURPLUS_TYPE];

type SurplusWarehouseData = {
  id: number;
  name: string;
  status: WarehouseStatus;
};

export type Surplus = {
  id: number;
  warehouse: SurplusWarehouseData;
  warehouseTransfer: TransferReference | null;
  surplusNumber: string;
  status: SurplusStatus;
  type: SurplusType;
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
