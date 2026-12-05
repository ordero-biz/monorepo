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
