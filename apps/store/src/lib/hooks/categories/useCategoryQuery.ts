'use client';

import { useQuery } from '@tanstack/react-query';
import { getCategory } from '@/lib/client/api/categories';
import { categoryQueryOptions } from '@/lib/query/categories/categoriesQueryOptions';

type CategoryQueryOptions = {
  enabled?: boolean;
};

export const useCategoryQuery = (
  categoryId: string | number,
  options?: CategoryQueryOptions
) =>
  useQuery({
    ...categoryQueryOptions(categoryId, getCategory),
    enabled: options?.enabled,
  });
