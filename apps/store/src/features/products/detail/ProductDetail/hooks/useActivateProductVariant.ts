import type { ApiError } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateProductVariant } from '@/lib/client/api/products';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductVariant } from '@/lib/domain/products/types';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { assertActivationConfirmed } from '@/lib/utils/assertActivationConfirmed';
import { invalidateProductQueries } from '../../../shared/invalidateProductQueries';

type UseActivateProductVariantArgs = {
  onActivated: () => Promise<void> | void;
  productId: number;
  variantId: number;
  variantName: string;
};

export const useActivateProductVariant = ({
  onActivated,
  productId,
  variantId,
  variantName,
}: UseActivateProductVariantArgs) => {
  const { add: addToast } = useToastManager();
  const queryClient = useQueryClient();

  const activateVariantMutation = useMutation<ProductVariant, ApiError>({
    mutationFn: async () => {
      const result = await updateProductVariant({
        productVariantId: variantId,
        status: PRODUCT_STATUS.ACTIVE,
      });

      return assertActivationConfirmed({
        activeStatus: PRODUCT_STATUS.ACTIVE,
        entityLabel: 'variant',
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
        description: `Variant ${variantName} was activated`,
        type: 'success',
      });

      await onActivated();
    },
  });

  return {
    handleActivate: () => activateVariantMutation.mutate(),
    isActivating: activateVariantMutation.isPending,
  };
};
