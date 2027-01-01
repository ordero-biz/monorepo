'use client';

import { INVENTORY_COUNTS_STATUS_SEARCH_PARAM } from '@/lib/domain/inventory-counts/constants';
import type { InventoryCountStatus } from '@/lib/domain/inventory-counts/types';
import { getInventoryCountsListFilter } from '@/lib/domain/inventory-counts/url';
import type { ResetPagination } from '@/lib/hooks/useListSearchParams';
import type { SearchParamsLike } from '@/lib/utils/url';

type UseInventoryCountsListStatusArgs = {
  resetPagination: ResetPagination;
  searchParams: SearchParamsLike;
};

export const useInventoryCountsListStatus = ({
  resetPagination,
  searchParams,
}: UseInventoryCountsListStatusArgs) => {
  const status = getInventoryCountsListFilter(searchParams)?.status;

  const setStatus = (nextStatus?: InventoryCountStatus) => {
    if (nextStatus === status) {
      return;
    }

    resetPagination({
      updateSearchParams: (nextSearchParams) => {
        if (nextStatus) {
          nextSearchParams.set(
            INVENTORY_COUNTS_STATUS_SEARCH_PARAM,
            nextStatus
          );
          return;
        }

        nextSearchParams.delete(INVENTORY_COUNTS_STATUS_SEARCH_PARAM);
      },
    });
  };

  return { setStatus, status };
};
