import type { ApiError } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteProductVariant } from '@/lib/client/api/products';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { invalidateProductQueries } from '../../../shared/invalidateProductQueries';

type UseDeleteProductVariantArgs = {
  onDeleted: () => Promise<void> | void;
  productId: number;
  variantId: number;
  variantName: string;
};

export const useDeleteProductVariant = ({
  onDeleted,
  productId,
  variantId,
  variantName,
}: UseDeleteProductVariantArgs) => {
  const { add: addToast } = useToastManager();
  const queryClient = useQueryClient();

  const deleteVariantMutation = useMutation<void, ApiError>({
    mutationFn: async () => {
      const result = await deleteProductVariant(variantId);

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
      await invalidateProductQueries(queryClient, productId);
      addToast({
        description: `Variant ${variantName} was deleted`,
        type: 'success',
      });

      await onDeleted();
    },
  });

  return {
    handleDelete: () => deleteVariantMutation.mutate(),
    isDeleting: deleteVariantMutation.isPending,
  };
};
