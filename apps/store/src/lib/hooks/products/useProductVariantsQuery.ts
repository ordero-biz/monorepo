'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getProductVariants } from '@/lib/client/api/products';
import type { ProductsListFilter } from '@/lib/domain/products/types';
import { productVariantsListQueryOptions } from '@/lib/query/products/productsQueryOptions';
import type { PaginationSearchInput } from '@/lib/utils/url';

type ProductVariantsQueryOptions = {
  enabled?: boolean;
};

export const useProductVariantsQuery = (
  input?: PaginationSearchInput,
  filter?: ProductsListFilter,
  options?: ProductVariantsQueryOptions
) =>
  useQuery({
    ...productVariantsListQueryOptions(getProductVariants, input, filter),
    enabled: options?.enabled,
    // Keeps the table and its search field mounted while the next page loads.
    placeholderData: keepPreviousData,
  });
