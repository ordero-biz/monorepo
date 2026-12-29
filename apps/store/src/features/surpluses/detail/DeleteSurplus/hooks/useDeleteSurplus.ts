'use client';

import type { ApiError } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useMutation } from '@tanstack/react-query';
import { deleteSurplus } from '@/lib/client/api/surpluses';

type UseDeleteSurplusArgs = {
  surplusId: number;
  onDeleted: () => Promise<void> | void;
};

export const useDeleteSurplus = ({
  surplusId,
  onDeleted,
}: UseDeleteSurplusArgs) => {
  const { add: addToast } = useToastManager();

  const deleteSurplusMutation = useMutation<void, ApiError>({
    mutationFn: async () => {
      const result = await deleteSurplus(surplusId);

      if (!result.ok) {
        throw result.error;
      }
    },
    onError: (error) => {
      addToast({
        description: error.message,
        type: 'error',
      });
    },
    onSuccess: async () => {
      addToast({
        description: 'Surplus was deleted.',
        type: 'success',
      });
      await onDeleted();
    },
  });

  return {
    handleDelete: () => deleteSurplusMutation.mutate(),
    isDeleting: deleteSurplusMutation.isPending,
  };
};
