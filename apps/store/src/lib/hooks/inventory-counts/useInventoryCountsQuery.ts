'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getInventoryCounts } from '@/lib/client/api/inventory-counts';
import type { InventoryCountsListFilter } from '@/lib/domain/inventory-counts/types';
import { inventoryCountsListQueryOptions } from '@/lib/query/inventory-counts/inventoryCountsQueryOptions';
import type { PaginationSearchInput } from '@/lib/utils/url';

export const useInventoryCountsQuery = (
  input?: PaginationSearchInput,
  filter?: InventoryCountsListFilter
) =>
  useQuery({
    ...inventoryCountsListQueryOptions(getInventoryCounts, input, filter),
    // Keeps the table and its filters mounted while the next page loads.
    placeholderData: keepPreviousData,
  });
