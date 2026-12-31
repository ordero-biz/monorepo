import {
  DEFAULT_PAGE,
  getListSearch,
  getQuerySearch,
  LIST_SEARCH_PARAM,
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
  {
    page = DEFAULT_PAGE.page,
    size = DEFAULT_PAGE.size,
    sort,
  }: PaginationSearchInput = {},
  filter?: SuppliesListFilter
) =>
  getQuerySearch({
    page: Math.max(0, page - 1),
    size,
    sort,
    [LIST_SEARCH_PARAM]: filter?.search,
  });
