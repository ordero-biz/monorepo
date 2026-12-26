import {
  getListSearch,
  getPaginationSearch,
  type PaginationSearchInput,
  type SearchParamsLike,
} from '@/lib/utils/url';
import { PRODUCTS_LIST_MODE } from './constants';
import type { ProductsListFilter } from './types';

export const getProductsListMode = (value?: string | string[] | null) => {
  const listMode = Array.isArray(value) ? value[0] : value;

  return listMode === PRODUCTS_LIST_MODE.products
    ? PRODUCTS_LIST_MODE.products
    : PRODUCTS_LIST_MODE.variants;
};

export const getProductsListFilter = (
  searchParams: SearchParamsLike = {}
): ProductsListFilter | undefined => {
  const search = getListSearch(searchParams);

  return search ? { search } : undefined;
};

export const getProductsSearch = (
  input?: PaginationSearchInput,
  filter?: ProductsListFilter
) => {
  const searchParams = new URLSearchParams(getPaginationSearch(input));

  if (filter) {
    searchParams.set('search', filter.search);
  }

  return searchParams.toString();
};
