import type { ApiError } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateCategory } from '@/lib/client/api/categories';
import { CATEGORY_STATUS } from '@/lib/domain/categories/constants';
import type { Category } from '@/lib/domain/categories/types';
import { categoriesQueryKeys } from '@/lib/query/categories/categoriesQueryKeys';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { assertActivationConfirmed } from '@/lib/utils/assertActivationConfirmed';

type UseActivateCategoryArgs = {
  categoryId: number;
  categoryName: string;
  onActivated: () => Promise<void> | void;
};

export const useActivateCategory = ({
  categoryId,
  categoryName,
  onActivated,
}: UseActivateCategoryArgs) => {
  const { add: addToast } = useToastManager();
  const queryClient = useQueryClient();

  const activateCategoryMutation = useMutation<Category, ApiError>({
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
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: categoriesQueryKeys.list,
        }),
        queryClient.invalidateQueries({
          queryKey: categoriesQueryKeys.detail(categoryId),
        }),
      ]);
      addToast({
        description: `Category ${categoryName} was activated`,
        type: 'success',
      });

      await onActivated();
    },
  });

  return {
    handleActivate: () => activateCategoryMutation.mutate(),
    isActivating: activateCategoryMutation.isPending,
  };
};
