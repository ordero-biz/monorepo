'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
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
  // Keeps the picked name visible until the category request answers.
  const [selectedCategory, setSelectedCategory] =
    useState<CategorySelection | null>(null);

  useEffect(() => {
    setCategoryIdState(searchParamsCategoryId);
  }, [searchParamsCategoryId]);

  const categoryQuery = useCategoryQuery(categoryId ?? '', {
    enabled: categoryId !== undefined,
  });

  const setCategory = (category: CategorySelection | null) => {
    const nextCategoryId = category?.id;

    if (nextCategoryId === categoryId) {
      return;
    }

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

    return categoryQuery.isError ? 'Unknown category' : undefined;
  };

  return {
    category:
      categoryId === undefined
        ? null
        : { id: categoryId, name: getCategoryName() ?? '' },
    setCategory,
  };
};
