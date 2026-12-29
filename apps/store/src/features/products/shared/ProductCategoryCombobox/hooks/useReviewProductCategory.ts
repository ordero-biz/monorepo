import type { ApiError } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getCategory, updateCategory } from '@/lib/client/api/categories';
import { CATEGORY_STATUS } from '@/lib/domain/categories/constants';
import type { Category } from '@/lib/domain/categories/types';
import { categoriesQueryKeys } from '@/lib/query/categories/categoriesQueryKeys';
import { categoryQueryOptions } from '@/lib/query/categories/categoriesQueryOptions';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { assertActivationConfirmed } from '@/lib/utils/assertActivationConfirmed';

export const useReviewProductCategory = (categoryId: number) => {
  const { add: addToast } = useToastManager();
  const queryClient = useQueryClient();

  const categoryQuery = useQuery({
    ...categoryQueryOptions(categoryId, getCategory),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const activateCategory = useMutation<Category, ApiError>({
    mutationFn: async () => {
      const result = await updateCategory({
        categoryId,
        status: CATEGORY_STATUS.ACTIVE,
      });

      return assertActivationConfirmed({
        activeStatus: CATEGORY_STATUS.ACTIVE,
        entityLabel: 'category',
        result,
      });
    },
    onError: (error) => {
      addToast({
        description: getApiErrorMessage(error),
        type: 'error',
      });
    },
    onSuccess: (category) => {
      queryClient.setQueryData(
        categoriesQueryKeys.detail(category.id),
        category
      );

      // Mark related caches stale: lists, dropdowns, and other category details
      // may still show this category as Draft, including as a parent.
      // Active queries refetch now; inactive queries refresh when used again.
      // Exclude this category's exact detail query, already updated above.
      queryClient.invalidateQueries({
        queryKey: ['categories'],
        predicate: (query) =>
          !(
            query.queryKey.length === 3 &&
            query.queryKey[1] === 'detail' &&
            query.queryKey[2] === String(categoryId)
          ),
      });
    },
  });

  return {
    categoryQuery,
    activateCategory,
  };
};
