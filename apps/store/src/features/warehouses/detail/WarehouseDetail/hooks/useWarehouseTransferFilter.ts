'use client';

import {
  WAREHOUSE_TRANSFER_DIRECTION_SEARCH_PARAM,
  WAREHOUSE_TRANSFER_STATUS_SEARCH_PARAM,
} from '@/lib/domain/warehouses/constants';
import type { WarehouseTransferFilter } from '@/lib/domain/warehouses/types';
import { getWarehouseTransferFilter } from '@/lib/domain/warehouses/url';
import type { ResetPagination } from '@/lib/hooks/useListSearchParams';
import type { SearchParamsLike } from '@/lib/utils/url';

type UseWarehouseTransferFilterArgs = {
  resetPagination: ResetPagination;
  searchParams: SearchParamsLike;
};

export const useWarehouseTransferFilter = ({
  resetPagination,
  searchParams,
}: UseWarehouseTransferFilterArgs) => {
  const filter = getWarehouseTransferFilter(searchParams);

  const setFilter = (nextFilter?: WarehouseTransferFilter) => {
    if (
      filter?.direction === nextFilter?.direction &&
      filter?.status === nextFilter?.status
    ) {
      return;
    }

    resetPagination({
      updateSearchParams: (nextSearchParams) => {
        if (nextFilter) {
          nextSearchParams.set(
            WAREHOUSE_TRANSFER_DIRECTION_SEARCH_PARAM,
            nextFilter.direction
          );
          nextSearchParams.set(
            WAREHOUSE_TRANSFER_STATUS_SEARCH_PARAM,
            nextFilter.status
          );
          return;
        }

        nextSearchParams.delete(WAREHOUSE_TRANSFER_DIRECTION_SEARCH_PARAM);
        nextSearchParams.delete(WAREHOUSE_TRANSFER_STATUS_SEARCH_PARAM);
      },
    });
  };

  return { filter, setFilter };
};
