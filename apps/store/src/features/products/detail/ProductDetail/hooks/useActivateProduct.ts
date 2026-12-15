import type { ApiError } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateProductGroup } from '@/lib/client/api/products';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductGroupDetails } from '@/lib/domain/products/types';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { assertActivationConfirmed } from '@/lib/utils/assertActivationConfirmed';
import { invalidateProductQueries } from '../../../shared/invalidateProductQueries';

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

  const activateProductMutation = useMutation<ProductGroupDetails, ApiError>({
    mutationFn: async () => {
      const result = await updateProductGroup({
        productGroupId: productId,
        status: PRODUCT_STATUS.ACTIVE,
      });

      return assertActivationConfirmed({
        activeStatus: PRODUCT_STATUS.ACTIVE,
        entityLabel: 'product',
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
      await invalidateProductQueries(queryClient, productId);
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
