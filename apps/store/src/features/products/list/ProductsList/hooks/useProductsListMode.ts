'use client';

import { PRODUCTS_LIST_MODE_SEARCH_PARAM } from '@/lib/domain/products/constants';
import { getProductsListMode } from '@/lib/domain/products/url';
import type { ResetPagination } from '@/lib/hooks/usePaginationSearchParams';
import { getSearchParamValue, type SearchParamsLike } from '@/lib/utils/url';
import type { ProductsListMode } from '../types';

type UseProductsListModeArgs = {
  resetPagination: ResetPagination;
  searchParams: SearchParamsLike;
};

export const useProductsListMode = ({
  resetPagination,
  searchParams,
}: UseProductsListModeArgs) => {
  const listMode = getProductsListMode(
    getSearchParamValue(searchParams, PRODUCTS_LIST_MODE_SEARCH_PARAM)
  );

  const setListMode = (nextListMode: ProductsListMode) => {
    if (nextListMode === listMode) {
      return;
    }

    resetPagination({
      updateSearchParams: (nextSearchParams) => {
        nextSearchParams.set(PRODUCTS_LIST_MODE_SEARCH_PARAM, nextListMode);
      },
    });
  };

  return {
    listMode,
    setListMode,
  };
};
