'use client';

import type { ApiError } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useMutation } from '@tanstack/react-query';
import { deleteLoss } from '@/lib/client/api/losses';
import { getApiErrorMessage } from '@/lib/utils/apiError';

type UseDeleteLossArgs = {
  lossId: number;
  onDeleted: () => Promise<void> | void;
};

export const useDeleteLoss = ({ lossId, onDeleted }: UseDeleteLossArgs) => {
  const { add: addToast } = useToastManager();

  const deleteLossMutation = useMutation<void, ApiError>({
    mutationFn: async () => {
      const result = await deleteLoss(lossId);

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
        description: 'Loss was deleted.',
        type: 'success',
      });
      await onDeleted();
    },
  });

  return {
    handleDelete: () => deleteLossMutation.mutate(),
    isDeleting: deleteLossMutation.isPending,
  };
};
