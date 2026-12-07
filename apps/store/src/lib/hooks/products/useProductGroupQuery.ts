'use client';

import { useQuery } from '@tanstack/react-query';
import { getProductGroup } from '@/lib/client/api/products';
import { productGroupQueryOptions } from '@/lib/query/products/productsQueryOptions';

export const useProductGroupQuery = (productGroupId: string | number) =>
  useQuery(productGroupQueryOptions(productGroupId, getProductGroup));
