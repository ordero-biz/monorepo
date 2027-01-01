'use client';

import { useState } from 'react';
import { INVENTORY_COUNTS_WAREHOUSE_SEARCH_PARAM } from '@/lib/domain/inventory-counts/constants';
import { getInventoryCountsListFilter } from '@/lib/domain/inventory-counts/url';
import type { WarehouseSelection } from '@/lib/domain/warehouses/types';
import type { ResetPagination } from '@/lib/hooks/useListSearchParams';
import { useWarehouseQuery } from '@/lib/hooks/warehouses/useWarehouseQuery';
import type { SearchParamsLike } from '@/lib/utils/url';

type UseInventoryCountsListWarehouseArgs = {
  resetPagination: ResetPagination;
  searchParams: SearchParamsLike;
};

export const useInventoryCountsListWarehouse = ({
  resetPagination,
  searchParams,
}: UseInventoryCountsListWarehouseArgs) => {
  const warehouseId = getInventoryCountsListFilter(searchParams)?.warehouseId;
  // Keeps the picked name visible until the warehouse request answers.
  const [selectedWarehouse, setSelectedWarehouse] =
    useState<WarehouseSelection | null>(null);

  const warehouseQuery = useWarehouseQuery(warehouseId ?? '', {
    enabled: warehouseId !== undefined,
  });

  const setWarehouse = (nextWarehouse: WarehouseSelection | null) => {
    const nextWarehouseId = nextWarehouse?.id;

    if (nextWarehouseId === warehouseId) {
      return;
    }

    setSelectedWarehouse(nextWarehouse);
    resetPagination({
      updateSearchParams: (nextSearchParams) => {
        if (nextWarehouseId) {
          nextSearchParams.set(
            INVENTORY_COUNTS_WAREHOUSE_SEARCH_PARAM,
            String(nextWarehouseId)
          );
          return;
        }

        nextSearchParams.delete(INVENTORY_COUNTS_WAREHOUSE_SEARCH_PARAM);
      },
    });
  };

  const getWarehouseName = () => {
    if (warehouseQuery.data) {
      return warehouseQuery.data.name;
    }

    if (warehouseQuery.isError) {
      return 'Unknown warehouse';
    }

    if (selectedWarehouse?.id === warehouseId) {
      return selectedWarehouse?.name;
    }

    return 'Loading...';
  };

  const warehouseStatus =
    warehouseQuery.data?.status ??
    (warehouseQuery.isError
      ? undefined
      : selectedWarehouse && selectedWarehouse.id === warehouseId
        ? selectedWarehouse.status
        : undefined);

  return {
    setWarehouse,
    warehouse:
      warehouseId === undefined
        ? null
        : {
            id: warehouseId,
            name: getWarehouseName() ?? 'Loading...',
            ...(warehouseStatus ? { status: warehouseStatus } : {}),
          },
  };
};
