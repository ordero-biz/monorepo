import {
  DEFAULT_PAGE,
  getListSearch,
  getQuerySearch,
  getSearchParamValues,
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

const getCategoryIds = (searchParams: SearchParamsLike) => {
  const categoryIds = getSearchParamValues(
    searchParams,
    PRODUCTS_CATEGORY_SEARCH_PARAM
  )
    .map(Number)
    .filter((id) => Number.isInteger(id) && id > 0);

  return [...new Set(categoryIds)];
};

export const getProductsListFilter = (
  searchParams: SearchParamsLike = {}
): ProductsListFilter | undefined => {
  const categoryIds = getCategoryIds(searchParams);
  const search = getListSearch(searchParams);

  if (categoryIds.length === 0 && !search) {
    return undefined;
  }

  return {
    ...(categoryIds.length > 0 ? { categoryIds } : {}),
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
    [PRODUCTS_CATEGORY_SEARCH_PARAM]: filter?.categoryIds,
    [LIST_SEARCH_PARAM]: filter?.search,
  });
