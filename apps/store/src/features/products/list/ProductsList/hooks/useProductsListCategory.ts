'use client';

import { useState } from 'react';
import type { CategorySelection } from '@/lib/domain/categories/types';
import { PRODUCTS_CATEGORY_SEARCH_PARAM } from '@/lib/domain/products/constants';
import { getProductsListFilter } from '@/lib/domain/products/url';
import { useCategoryQuery } from '@/lib/hooks/categories/useCategoryQuery';
import type { ResetPagination } from '@/lib/hooks/useListSearchParams';
import type { SearchParamsLike } from '@/lib/utils/url';

type UseProductsListCategoryArgs = {
  resetPagination: ResetPagination;
  searchParams: SearchParamsLike;
};

export const useProductsListCategory = ({
  resetPagination,
  searchParams,
}: UseProductsListCategoryArgs) => {
  const categoryId = getProductsListFilter(searchParams)?.categoryId;
  // Keeps the picked name visible until the category request answers.
  const [selectedCategory, setSelectedCategory] =
    useState<CategorySelection | null>(null);

  const categoryQuery = useCategoryQuery(categoryId ?? '', {
    enabled: categoryId !== undefined,
  });

  const setCategory = (category: CategorySelection | null) => {
    const nextCategoryId = category?.id;

    if (nextCategoryId === categoryId) {
      return;
    }

    setSelectedCategory(category);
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

    if (categoryQuery.isError) {
      return 'Unknown category';
    }

    if (selectedCategory?.id === categoryId) {
      return selectedCategory?.name;
    }

    return 'Loading...';
  };

  const categoryStatus =
    categoryQuery.data?.status ??
    (categoryQuery.isError
      ? undefined
      : selectedCategory && selectedCategory.id === categoryId
        ? selectedCategory.status
        : undefined);

  return {
    category:
      categoryId === undefined
        ? null
        : {
            id: categoryId,
            name: getCategoryName() ?? 'Loading...',
            ...(categoryStatus ? { status: categoryStatus } : {}),
          },
    setCategory,
  };
};
