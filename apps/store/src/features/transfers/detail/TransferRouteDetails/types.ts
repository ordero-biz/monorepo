import type { ChipColor } from '@ordero/ui';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import type { WarehouseSelection } from '@/lib/domain/warehouses/types';

export type TransferRouteDetailsProps = {
  transfer: TransferDetails;
};

export type TransferRouteWarehouseProps = {
  label: string;
  warehouse: WarehouseSelection;
  state: string;
  stateColor: ChipColor;
};
