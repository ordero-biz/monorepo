'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import type { CategorySelection } from '@/lib/domain/categories/types';
import { PRODUCTS_CATEGORY_SEARCH_PARAM } from '@/lib/domain/products/constants';
import { getProductsListFilter } from '@/lib/domain/products/url';
import { useCategoryQuery } from '@/lib/hooks/categories/useCategoryQuery';
import type { ResetPagination } from '@/lib/hooks/usePaginationSearchParams';

type UseProductsListCategoryArgs = {
  resetPagination: ResetPagination;
};

export const useProductsListCategory = ({
  resetPagination,
}: UseProductsListCategoryArgs) => {
  const searchParams = useSearchParams();
  const searchParamsCategoryId =
    getProductsListFilter(searchParams)?.categoryId;
  const [categoryId, setCategoryIdState] = useState(searchParamsCategoryId);
  const categoryIdRef = useRef(searchParamsCategoryId);
  // Tracks the latest local change so an earlier navigation settling cannot overwrite it.
  // Uses null to represent a pending clear and undefined when no update is in flight.
  const pendingCategoryIdRef = useRef<number | null | undefined>(undefined);
  // Keeps the picked name visible until the category request answers.
  const [selectedCategory, setSelectedCategory] =
    useState<CategorySelection | null>(null);

  useEffect(() => {
    if (pendingCategoryIdRef.current !== undefined) {
      if ((searchParamsCategoryId ?? null) === pendingCategoryIdRef.current) {
        pendingCategoryIdRef.current = undefined;
      }

      return;
    }

    if (searchParamsCategoryId === categoryIdRef.current) {
      return;
    }

    categoryIdRef.current = searchParamsCategoryId;
    setCategoryIdState(searchParamsCategoryId);
  }, [searchParamsCategoryId]);

  const categoryQuery = useCategoryQuery(categoryId ?? '', {
    enabled: categoryId !== undefined,
  });

  const setCategory = (category: CategorySelection | null) => {
    const nextCategoryId = category?.id;

    if (nextCategoryId === categoryIdRef.current) {
      return;
    }

    categoryIdRef.current = nextCategoryId;
    pendingCategoryIdRef.current = nextCategoryId ?? null;
    setSelectedCategory(category);
    setCategoryIdState(nextCategoryId);
    resetPagination({
      updateSearchParams: (nextSearchParams) => {
        if (nextCategoryId) {
          nextSearchParams.set(
            PRODUCTS_CATEGORY_SEARCH_PARAM,
            String(nextCategoryId)
          );
          return;
        }

        nextSearchParams.delete(PRODUCTS_CATEGORY_SEARCH_PARAM);
      },
    });
  };

  const getCategoryName = () => {
    if (categoryQuery.data) {
      return categoryQuery.data.name;
    }

    if (selectedCategory?.id === categoryId) {
      return selectedCategory?.name;
    }

    return categoryQuery.isError ? 'Unknown category' : 'Loading...';
  };

  return {
    category:
      categoryId === undefined
        ? null
        : { id: categoryId, name: getCategoryName() ?? 'Loading...' },
    setCategory,
  };
};
