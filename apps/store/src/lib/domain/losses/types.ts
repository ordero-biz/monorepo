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
