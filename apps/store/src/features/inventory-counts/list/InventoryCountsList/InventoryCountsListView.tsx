'use client';

import {
  INVENTORY_COUNTS_STATUS_SEARCH_PARAM,
  INVENTORY_COUNTS_WAREHOUSE_SEARCH_PARAM,
} from '@/lib/domain/inventory-counts/constants';
import { getInventoryCountsListFilter } from '@/lib/domain/inventory-counts/url';
import { useListSearchParams } from '@/lib/hooks/useListSearchParams';
import { useInventoryCountsListStatus } from './hooks/useInventoryCountsListStatus';
import { useInventoryCountsListWarehouse } from './hooks/useInventoryCountsListWarehouse';
import { InventoryCountsList } from './InventoryCountsList';
import { InventoryCountsListHeader } from './InventoryCountsListHeader';
import type { InventoryCountsListViewProps } from './types';

export const InventoryCountsListView = ({
  paginationInput,
}: InventoryCountsListViewProps) => {
  const {
    page,
    paginationInput: currentPaginationInput,
    resetPagination,
    searchParams,
    setPagination,
    size,
  } = useListSearchParams({ paginationInput });

  const { setStatus, status } = useInventoryCountsListStatus({
    resetPagination,
    searchParams,
  });
  const { setWarehouse, warehouse } = useInventoryCountsListWarehouse({
    resetPagination,
    searchParams,
  });

  const clearFilters = () =>
    resetPagination({
      updateSearchParams: (nextSearchParams) => {
        nextSearchParams.delete(INVENTORY_COUNTS_STATUS_SEARCH_PARAM);
        nextSearchParams.delete(INVENTORY_COUNTS_WAREHOUSE_SEARCH_PARAM);
      },
    });

  const pagination = {
    page,
    setPagination,
    size,
  };

  const statusFilter = {
    onValueChange: setStatus,
    value: status,
  };

  const warehouseFilter = {
    onValueChange: setWarehouse,
    value: warehouse,
  };

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <InventoryCountsListHeader />
      <InventoryCountsList
        filter={getInventoryCountsListFilter(searchParams)}
        onClearFilters={clearFilters}
        pagination={pagination}
        paginationInput={currentPaginationInput}
        statusFilter={statusFilter}
        warehouseFilter={warehouseFilter}
      />
    </div>
  );
};
