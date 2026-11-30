import type { ReactNode } from 'react';
import type {
  Warehouse,
  WarehouseTransferFilter,
} from '@/lib/domain/warehouses/types';
import type { PaginationSearchInput } from '@/lib/utils/url';

export type WarehouseDetailProps = {
  warehouseId: string;
  paginationInput?: PaginationSearchInput;
};

export type WarehouseDetailProductsProps = {
  warehouseId: string;
  paginationInput?: PaginationSearchInput;
  headerActions?: ReactNode;
};

export type WarehouseDetailSuppliesProps = WarehouseDetailProductsProps;
export type WarehouseDetailTransfersProps = WarehouseDetailProductsProps;
export type WarehouseDetailListsProps = WarehouseDetailProps;

export type WarehouseDetailHeaderProps = {
  warehouse: Warehouse;
};

export type WarehouseDetailInfoProps = {
  warehouse: Warehouse;
};

export type WarehouseDetailInventoryValueProps = {
  totalPrice: number;
};

export type WarehouseDetailTransfersSummaryProps = {
  warehouseId: string;
  filter?: WarehouseTransferFilter;
  onFilterChange: (filter?: WarehouseTransferFilter) => void;
};

export type WarehouseDetailField = {
  label: string;
  value: Warehouse[keyof Warehouse];
};

export type ActivateWarehouseDialogTriggerProps = {
  warehouse: Warehouse;
};

export type ActivateWarehouseDialogProps = {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  warehouse: Warehouse;
};

export type WarehouseDetailListHeaderProps = {
  title: string;
  total?: number;
  actions?: ReactNode;
  /** Rendered below the title row, e.g. a list summary. */
  children?: ReactNode;
};
