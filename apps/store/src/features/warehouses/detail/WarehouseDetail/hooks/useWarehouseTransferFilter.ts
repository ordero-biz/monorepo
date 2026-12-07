'use client';

import { useSearchParams } from 'next/navigation';
import {
  WAREHOUSE_TRANSFER_DIRECTION_SEARCH_PARAM,
  WAREHOUSE_TRANSFER_STATUS_SEARCH_PARAM,
} from '@/lib/domain/warehouses/constants';
import type { WarehouseTransferFilter } from '@/lib/domain/warehouses/types';
import { getWarehouseTransferFilter } from '@/lib/domain/warehouses/url';
import { usePaginationSearchParams } from '@/lib/hooks/usePaginationSearchParams';
import type { PaginationSearchInput } from '@/lib/utils/url';

type UseWarehouseTransferFilterArgs = {
  paginationInput?: PaginationSearchInput;
};

export const useWarehouseTransferFilter = ({
  paginationInput,
}: UseWarehouseTransferFilterArgs) => {
  const searchParams = useSearchParams();
  const { resetPagination } = usePaginationSearchParams({ paginationInput });
  const filter = getWarehouseTransferFilter(
    searchParams.get(WAREHOUSE_TRANSFER_DIRECTION_SEARCH_PARAM),
    searchParams.get(WAREHOUSE_TRANSFER_STATUS_SEARCH_PARAM)
  );

  const setFilter = (nextFilter?: WarehouseTransferFilter) => {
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
