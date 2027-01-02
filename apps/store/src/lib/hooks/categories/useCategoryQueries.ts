'use client';

import { useQueries } from '@tanstack/react-query';
import { getCategory } from '@/lib/client/api/categories';
import { categoryQueryOptions } from '@/lib/query/categories/categoriesQueryOptions';

export const useCategoryQueries = (categoryIds: readonly (string | number)[]) =>
  useQueries({
    queries: categoryIds.map((categoryId) =>
      categoryQueryOptions(categoryId, getCategory)
    ),
  });
