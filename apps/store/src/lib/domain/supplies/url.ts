import {
  getListSearch,
  getPaginationSearch,
  type PaginationSearchInput,
  type SearchParamsLike,
} from '@/lib/utils/url';
import type { SuppliesListFilter } from './types';

export const getSuppliesListFilter = (
  searchParams: SearchParamsLike = {}
): SuppliesListFilter | undefined => {
  const search = getListSearch(searchParams);

  return search ? { search } : undefined;
};

export const getSuppliesSearch = (
  input?: PaginationSearchInput,
  filter?: SuppliesListFilter
) => {
  const searchParams = new URLSearchParams(getPaginationSearch(input));

  if (filter) {
    searchParams.set('search', filter.search);
  }

  return searchParams.toString();
};
