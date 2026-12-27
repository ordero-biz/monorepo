import {
  DEFAULT_PAGE,
  getIntegerSearchParam,
  getListSearch,
  getQuerySearch,
  LIST_SEARCH_PARAM,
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
  {
    page = DEFAULT_PAGE.page,
    size = DEFAULT_PAGE.size,
    sort,
  }: PaginationSearchInput = {},
  filter?: ProductsListFilter
) =>
  getQuerySearch({
    page: Math.max(0, page - 1),
    size,
    sort,
    [PRODUCTS_CATEGORY_SEARCH_PARAM]: filter?.categoryId,
    [LIST_SEARCH_PARAM]: filter?.search,
  });
