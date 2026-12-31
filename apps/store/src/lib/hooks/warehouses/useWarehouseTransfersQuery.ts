'use client';

import { useQuery } from '@tanstack/react-query';
import { getWarehouseTransfers } from '@/lib/client/api/warehouses';
import type { WarehouseTransferFilter } from '@/lib/domain/warehouses/types';
import { warehouseTransfersQueryOptions } from '@/lib/query/warehouses/warehousesQueryOptions';
import type { PaginationSearchInput } from '@/lib/utils/url';

const isSameTransferFilter = (
  previousFilter: WarehouseTransferFilter | Record<string, never>,
  nextFilter?: WarehouseTransferFilter
) => {
  const previous = 'direction' in previousFilter ? previousFilter : undefined;

  return (
    previous?.direction === nextFilter?.direction &&
    previous?.status === nextFilter?.status
  );
};

export const useWarehouseTransfersQuery = (
  warehouseId: string | number,
  input?: PaginationSearchInput,
  filter?: WarehouseTransferFilter
) =>
  useQuery({
    ...warehouseTransfersQueryOptions({
      warehouseId,
      fetchWarehouseTransfers: getWarehouseTransfers,
      input,
      filter,
    }),
    // Keep previous rows only while paging within the same warehouse and filter.
    placeholderData: (previousData, previousQuery) => {
      const previousKey = previousQuery?.queryKey;

      if (!previousKey) {
        return undefined;
      }

      const previousWarehouseId = previousKey[3];
      const previousFilter = previousKey[5];

      return previousWarehouseId === String(warehouseId) &&
        isSameTransferFilter(previousFilter, filter)
        ? previousData
        : undefined;
    },
  });
