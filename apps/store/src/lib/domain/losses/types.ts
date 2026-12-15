import type { UnitOfMeasurement } from '@/lib/domain/units-of-measurement/types';
import type { WarehouseStatus } from '@/lib/domain/warehouses/types';
import type { LOSS_STATUS } from './constants';

export type LossStatus = (typeof LOSS_STATUS)[keyof typeof LOSS_STATUS];

type LossWarehouseData = {
  id: number;
  name: string;
  status: WarehouseStatus;
};

export type Loss = {
  id: number;
  warehouse: LossWarehouseData;
  lossNumber: string;
  status: LossStatus;
  comment: string | null;
  totalPrice: number;
  completedAt: string | null;
  completedBy: string | null;
  createdAt: string;
};

export type LossProductVariantSummary = {
  id: number;
  name: string;
  sku: string;
  barcode: string;
};

export type LossEntry = {
  id: number;
  productVariant: LossProductVariantSummary;
  unitOfMeasurement: UnitOfMeasurement;
  quantity: number;
  totalPrice: number;
  comment: string | null;
};

export type LossDetails = Loss & {
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
  lossEntries: LossEntry[];
  version: number;
};
