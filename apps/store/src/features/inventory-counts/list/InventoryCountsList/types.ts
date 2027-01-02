import type { RefObject } from 'react';
import type {
  InventoryCountStatus,
  InventoryCountsListFilter,
} from '@/lib/domain/inventory-counts/types';
import type { WarehouseSelection } from '@/lib/domain/warehouses/types';
import type { TablePaginationController } from '@/lib/hooks/useTablePagination';
import type { PaginationSearchInput } from '@/lib/utils/url';

export type InventoryCountsListStatus = 'error' | 'pending' | 'ready';

export type InventoryCountsListStatusFilterProps = {
  onValueChange: (status?: InventoryCountStatus) => void;
  value?: InventoryCountStatus;
};

export type InventoryCountsListWarehouseFilterValue = Pick<
  WarehouseSelection,
  'id' | 'name'
> & {
  status?: WarehouseSelection['status'];
};

export type InventoryCountsListWarehouseFilterProps = {
  onValueChange: (warehouse: WarehouseSelection | null) => void;
  value: InventoryCountsListWarehouseFilterValue | null;
};

export type InventoryCountsListFiltersDrawerProps = {
  disabled: boolean;
  onReset: () => void;
  resultsCount?: number;
  statusFilter: InventoryCountsListStatusFilterProps;
  triggerRef: RefObject<HTMLButtonElement | null>;
  warehouseFilter: InventoryCountsListWarehouseFilterProps;
};

export type InventoryCountsListTableHeaderProps = {
  headingRef: RefObject<HTMLHeadingElement | null>;
  isFiltered?: boolean;
  isPlaceholderData?: boolean;
  onClearFilters: () => void;
  onClearStatus: () => void;
  onClearWarehouse: () => void;
  resultsCount?: number;
  status: InventoryCountsListStatus;
  statusFilter: InventoryCountsListStatusFilterProps;
  warehouseFilter: InventoryCountsListWarehouseFilterProps;
};

export type InventoryCountsListProps = {
  filter?: InventoryCountsListFilter;
  onClearFilters: () => void;
  pagination: TablePaginationController;
  paginationInput?: PaginationSearchInput;
  statusFilter: InventoryCountsListStatusFilterProps;
  warehouseFilter: InventoryCountsListWarehouseFilterProps;
};

export type InventoryCountsListResultsCountProps = {
  isFiltered: boolean;
  isLoading: boolean;
  resultsCount: number;
};

export type InventoryCountsListViewProps = {
  paginationInput?: PaginationSearchInput;
};
