import type { QueryClient } from '@tanstack/react-query';
import {
  productGroupsQueryKeys,
  productVariantsQueryKeys,
} from '@/lib/query/products/productsQueryKeys';

export const invalidateProductQueries = (
  queryClient: QueryClient,
  productId: string | number
) =>
  Promise.all([
    queryClient.invalidateQueries({
      queryKey: productGroupsQueryKeys.list,
    }),
    queryClient.invalidateQueries({
      queryKey: productGroupsQueryKeys.detail(productId),
    }),
    queryClient.invalidateQueries({
      queryKey: productVariantsQueryKeys.list,
    }),
  ]);
