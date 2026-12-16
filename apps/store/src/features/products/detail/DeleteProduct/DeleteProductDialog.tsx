import { Button, Dialog, Typography } from '@ordero/ui';
import { useQueryClient } from '@tanstack/react-query';
import {
  productGroupsQueryKeys,
  productVariantsQueryKeys,
} from '@/lib/query/products/productsQueryKeys';
import { useDeleteProduct } from './hooks/useDeleteProduct';
import type { DeleteProductDialogProps } from './types';

export const DeleteProductDialog = ({
  onDeleted,
  onOpenChange,
  open,
  product,
}: DeleteProductDialogProps) => {
  const queryClient = useQueryClient();

  const { handleDelete, isDeleting } = useDeleteProduct({
    onDeleted: async () => {
      await onDeleted?.();
      queryClient.removeQueries({
        queryKey: productGroupsQueryKeys.detail(product.id),
      });

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: productGroupsQueryKeys.list,
        }),
        queryClient.invalidateQueries({
          queryKey: productVariantsQueryKeys.list,
        }),
      ]);

      onOpenChange(false);
    },
    productId: product.id,
    productName: product.name,
  });

  const variantCount = product.productVariants?.length ?? 0;

  return (
    <Dialog.Root
      onOpenChange={(nextOpen) => {
        if (!isDeleting) {
          onOpenChange(nextOpen);
        }
      }}
      open={open}
    >
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Viewport>
          <Dialog.Popup size="xs">
            <Dialog.Header>
              <Dialog.Title>Delete product</Dialog.Title>
            </Dialog.Header>

            <Dialog.Content>
              <div className="flex flex-col gap-[var(--space-1-5)]">
                <Typography variant="body1">
                  Are you sure you want to delete{' '}
                  <strong>{product.name}</strong>?
                  {variantCount > 0
                    ? ` This will also delete its ${variantCount} ${variantCount === 1 ? 'variant' : 'variants'}.`
                    : ''}
                </Typography>
                <Typography variant="body1">
                  <strong>This action cannot be undone.</strong>
                </Typography>
              </div>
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
