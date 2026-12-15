import { Button, Dialog, Typography } from '@ordero/ui';
import { useDeleteProductVariant } from './hooks/useDeleteProductVariant';
import type { DeleteProductVariantDialogProps } from './types';

export const DeleteProductVariantDialog = ({
  onDeleted,
  onOpenChange,
  open,
  productId,
  variant,
}: DeleteProductVariantDialogProps) => {
  const { handleDelete, isDeleting } = useDeleteProductVariant({
    onDeleted: async () => {
      onOpenChange(false);
      await onDeleted();
    },
    productId,
    variantId: variant.id,
    variantName: variant.name,
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isDeleting) {
      return;
    }

    onOpenChange(nextOpen);
  };

  return (
    <Dialog.Root onOpenChange={handleOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Viewport>
          <Dialog.Popup size="xs">
            <Dialog.Header>
              <Dialog.Title>Delete variant</Dialog.Title>
            </Dialog.Header>

            <Dialog.Content>
              <Typography variant="body1">
                Are you sure you want to delete <strong>{variant.name}</strong>?
                This action cannot be undone.
              </Typography>
            </Dialog.Content>

            <Dialog.Footer closeButtonLabel="Cancel" closeDisabled={isDeleting}>
              <Button
                color="error"
                disabled={isDeleting}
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
