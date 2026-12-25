import {
  getIntegerSearchParam,
  getListSearch,
  getPaginationSearch,
  type PaginationSearchInput,
  type SearchParamsLike,
} from '@/lib/utils/url';
import {
  PRODUCTS_CATEGORY_SEARCH_PARAM,
  PRODUCTS_LIST_MODE,
} from './constants';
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
  const categoryId = getIntegerSearchParam(
    searchParams,
    PRODUCTS_CATEGORY_SEARCH_PARAM,
    1
  );
  const search = getListSearch(searchParams);

  if (!categoryId && !search) {
    return undefined;
  }

  return {
    ...(categoryId ? { categoryId } : {}),
    ...(search ? { search } : {}),
  };
};

export const getProductsSearch = (
  input?: PaginationSearchInput,
  filter?: ProductsListFilter
) => {
  const searchParams = new URLSearchParams(getPaginationSearch(input));

  if (filter?.categoryId) {
    searchParams.set(PRODUCTS_CATEGORY_SEARCH_PARAM, String(filter.categoryId));
  }

  if (filter?.search) {
    searchParams.set('search', filter.search);
  }

  return searchParams.toString();
};
