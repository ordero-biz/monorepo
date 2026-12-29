import { Button, Dialog, Typography } from '@ordero/ui';
import { useActivateProduct } from './hooks/useActivateProduct';
import type { ActivateProductDialogProps } from './types';

export const ActivateProductDialog = ({
  onOpenChange,
  open,
  product,
}: ActivateProductDialogProps) => {
  const { handleActivate, isActivating } = useActivateProduct({
    onActivated: () => {
      onOpenChange(false);
    },
    productId: product.id,
    productName: product.name,
  });

  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Viewport>
          <Dialog.Popup size="xs">
            <Dialog.Header>
              <Dialog.Title>Activate product</Dialog.Title>
            </Dialog.Header>

            <Dialog.Content>
              <div className="flex flex-col gap-[var(--space-2)]">
                <Typography variant="body1">
                  Are you sure you want to activate this product? Once active,
                  its active variants can be supplied and sold. Variants keep
                  their own status and can be activated individually.
                </Typography>
                <Typography variant="body1">
                  <strong>
                    This action cannot be undone, and product details will no
                    longer be editable.
                  </strong>
                </Typography>
              </div>
            </Dialog.Content>

            <Dialog.Footer
              closeButtonLabel="Cancel"
              closeDisabled={isActivating}
            >
              <Button
                color="primary"
                disabled={isActivating}
                onClick={handleActivate}
                type="button"
              >
                {isActivating ? 'Activating...' : 'Activate'}
              </Button>
            </Dialog.Footer>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
