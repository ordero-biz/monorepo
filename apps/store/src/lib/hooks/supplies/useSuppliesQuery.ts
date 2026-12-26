'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getSupplies } from '@/lib/client/api/supplies';
import type { SuppliesListFilter } from '@/lib/domain/supplies/types';
import { suppliesListQueryOptions } from '@/lib/query/supplies/suppliesQueryOptions';
import type { PaginationSearchInput } from '@/lib/utils/url';

export const useSuppliesQuery = (
  input?: PaginationSearchInput,
  filter?: SuppliesListFilter
) =>
  useQuery({
    ...suppliesListQueryOptions(getSupplies, input, filter),
    // Keeps the table and its search field mounted while the next page loads.
    placeholderData: keepPreviousData,
  });
