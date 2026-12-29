import type { ApiError } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useMutation } from '@tanstack/react-query';
import { deleteProductGroup } from '@/lib/client/api/products';
import { getApiErrorMessage } from '@/lib/utils/apiError';

type UseDeleteProductArgs = {
  onDeleted: () => Promise<void> | void;
  productId: number;
  productName: string;
};

export const useDeleteProduct = ({
  onDeleted,
  productId,
  productName,
}: UseDeleteProductArgs) => {
  const { add: addToast } = useToastManager();

  const deleteProductMutation = useMutation<void, ApiError>({
    mutationFn: async () => {
      const result = await deleteProductGroup(productId);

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
      addToast({
        description: `Product ${productName} was deleted`,
        type: 'success',
      });
      await onDeleted();
    },
  });

  return {
    handleDelete: () => deleteProductMutation.mutate(),
    isDeleting: deleteProductMutation.isPending,
  };
};
