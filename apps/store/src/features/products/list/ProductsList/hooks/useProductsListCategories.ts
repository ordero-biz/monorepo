'use client';

import { useState } from 'react';
import { PRODUCTS_CATEGORY_SEARCH_PARAM } from '@/lib/domain/products/constants';
import { getProductsListFilter } from '@/lib/domain/products/url';
import { useCategoryQueries } from '@/lib/hooks/categories/useCategoryQueries';
import type { ResetPagination } from '@/lib/hooks/useListSearchParams';
import type { SearchParamsLike } from '@/lib/utils/url';
import type { ProductsListCategoryFilterValue } from '../types';

type UseProductsListCategoriesArgs = {
  resetPagination: ResetPagination;
  searchParams: SearchParamsLike;
};

export const useProductsListCategories = ({
  resetPagination,
  searchParams,
}: UseProductsListCategoriesArgs) => {
  const categoryIds = getProductsListFilter(searchParams)?.categoryIds ?? [];
  // Keeps the picked names visible until the category requests answer.
  const [selectedCategories, setSelectedCategories] = useState<
    ProductsListCategoryFilterValue[]
  >([]);

  const categoryQueries = useCategoryQueries(categoryIds);

  const setCategories = (nextCategories: ProductsListCategoryFilterValue[]) => {
    const nextCategoryIds = nextCategories.map(({ id }) => id);

    if (
      nextCategoryIds.length === categoryIds.length &&
      nextCategoryIds.every((id) => categoryIds.includes(id))
    ) {
      return;
    }

    setSelectedCategories(nextCategories);
    resetPagination({
      updateSearchParams: (nextSearchParams) => {
        nextSearchParams.delete(PRODUCTS_CATEGORY_SEARCH_PARAM);

        for (const id of nextCategoryIds) {
          nextSearchParams.append(PRODUCTS_CATEGORY_SEARCH_PARAM, String(id));
        }
      },
    });
  };

  const categories = categoryIds.map(
    (id, index): ProductsListCategoryFilterValue => {
      const { data, isError } = categoryQueries[index];

      if (data) {
        return { id, name: data.name, status: data.status };
      }

      if (isError) {
        return { id, name: 'Unknown category' };
      }

      return (
        selectedCategories.find((category) => category.id === id) ?? {
          id,
          name: 'Loading...',
        }
      );
    }
  );

  return { categories, setCategories };
};
