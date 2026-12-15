'use client';

import { Button, Dialog, Typography } from '@ordero/ui';
import { useQueryClient } from '@tanstack/react-query';
import { lossesQueryKeys } from '@/lib/query/losses/lossesQueryKeys';
import { useDeleteLoss } from './hooks/useDeleteLoss';
import type { DeleteLossDialogProps } from './types';

export const DeleteLossDialog = ({
  disabled = false,
  loss,
  onDeleted,
  onOpenChange,
  open,
}: DeleteLossDialogProps) => {
  const queryClient = useQueryClient();

  const { handleDelete, isDeleting } = useDeleteLoss({
    lossId: loss.id,
    onDeleted: async () => {
      queryClient.removeQueries({
        queryKey: lossesQueryKeys.detail(loss.id),
      });

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: lossesQueryKeys.list,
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
              <Dialog.Title>Delete loss</Dialog.Title>
            </Dialog.Header>

            <Dialog.Content>
              <Typography variant="body1">
                {loss.lossNumber ? (
                  <>
                    Are you sure you want to delete the "
                    <strong>{loss.lossNumber}</strong>" loss?
                  </>
                ) : (
                  'Are you sure you want to delete this loss?'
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
