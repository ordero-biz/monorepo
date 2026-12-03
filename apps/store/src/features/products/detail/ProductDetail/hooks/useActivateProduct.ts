import type { ApiError } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateProductGroup } from '@/lib/client/api/products';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import {
  productGroupsQueryKeys,
  productVariantsQueryKeys,
} from '@/lib/query/products/productsQueryKeys';
import { getApiErrorMessage } from '@/lib/utils/apiError';

type UseActivateProductArgs = {
  onActivated: () => Promise<void> | void;
  productId: number;
  productName: string;
};

export const useActivateProduct = ({
  onActivated,
  productId,
  productName,
}: UseActivateProductArgs) => {
  const { add: addToast } = useToastManager();
  const queryClient = useQueryClient();

  const activateProductMutation = useMutation<void, ApiError>({
    mutationFn: async () => {
      const result = await updateProductGroup({
        productGroupId: productId,
        status: PRODUCT_STATUS.ACTIVE,
      });

      if (!result.ok) {
        throw result.error;
      }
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
          queryKey: productGroupsQueryKeys.list,
        }),
        queryClient.invalidateQueries({
          queryKey: productGroupsQueryKeys.detail(productId),
        }),
        queryClient.invalidateQueries({
          queryKey: productVariantsQueryKeys.list,
        }),
      ]);
      addToast({
        description: `Product ${productName} was activated`,
        type: 'success',
      });

      await onActivated();
    },
  });

  return {
    handleActivate: () => activateProductMutation.mutate(),
    isActivating: activateProductMutation.isPending,
  };
};
