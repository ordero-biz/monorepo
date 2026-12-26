'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getProductGroups } from '@/lib/client/api/products';
import type { ProductsListFilter } from '@/lib/domain/products/types';
import { productGroupsListQueryOptions } from '@/lib/query/products/productsQueryOptions';
import type { PaginationSearchInput } from '@/lib/utils/url';

type ProductGroupsQueryOptions = {
  enabled?: boolean;
};

export const useProductGroupsQuery = (
  input?: PaginationSearchInput,
  filter?: ProductsListFilter,
  options?: ProductGroupsQueryOptions
) =>
  useQuery({
    ...productGroupsListQueryOptions(getProductGroups, input, filter),
    enabled: options?.enabled,
    // Keeps the table and its search field mounted while the next page loads.
    placeholderData: keepPreviousData,
  });
