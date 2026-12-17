'use client';

import { useQuery } from '@tanstack/react-query';
import { getProductGroup } from '@/lib/client/api/products';
import { productGroupQueryOptions } from '@/lib/query/products/productsQueryOptions';

type UseProductGroupQueryOptions = {
  enabled?: boolean;
};

export const useProductGroupQuery = (
  productGroupId: string | number,
  options?: UseProductGroupQueryOptions
) =>
  useQuery({
    ...productGroupQueryOptions(productGroupId, getProductGroup),
    enabled: options?.enabled ?? true,
  });
