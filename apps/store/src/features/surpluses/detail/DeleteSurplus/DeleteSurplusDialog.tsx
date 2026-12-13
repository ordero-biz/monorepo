'use client';

import { Button, Dialog, Typography } from '@ordero/ui';
import { useQueryClient } from '@tanstack/react-query';
import { surplusesQueryKeys } from '@/lib/query/surpluses/surplusesQueryKeys';
import { useDeleteSurplus } from './hooks/useDeleteSurplus';
import type { DeleteSurplusDialogProps } from './types';

export const DeleteSurplusDialog = ({
  disabled = false,
  surplus,
  onDeleted,
  onOpenChange,
  open,
}: DeleteSurplusDialogProps) => {
  const queryClient = useQueryClient();

  const { handleDelete, isDeleting } = useDeleteSurplus({
    surplusId: surplus.id,
    onDeleted: async () => {
      queryClient.removeQueries({
        queryKey: surplusesQueryKeys.detail(surplus.id),
      });

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: surplusesQueryKeys.list,
        }),
        onDeleted?.(),
      ]);
      onOpenChange(false);
    },
  });

  return (
    <Dialog.Root
      onOpenChange={(nextOpen) => {
        if (!isDeleting) onOpenChange(nextOpen);
      }}
      open={open}
    >
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Viewport>
          <Dialog.Popup size="xs">
            <Dialog.Header>
              <Dialog.Title>Delete surplus</Dialog.Title>
            </Dialog.Header>

            <Dialog.Content>
              <Typography variant="body1">
                {surplus.surplusNumber ? (
                  <>
                    Are you sure you want to delete the "
                    <strong>{surplus.surplusNumber}</strong>" surplus?
                  </>
                ) : (
                  'Are you sure you want to delete this surplus?'
                )}
              </Typography>
            </Dialog.Content>

            <Dialog.Footer closeDisabled={isDeleting}>
              <Button
                color="error"
                disabled={disabled || isDeleting}
                onClick={handleDelete}
                type="button"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </Button>
            </Dialog.Footer>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
