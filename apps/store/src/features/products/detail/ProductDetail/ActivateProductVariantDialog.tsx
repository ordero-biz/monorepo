import { Button, Dialog, Typography } from '@ordero/ui';
import { useActivateProductVariant } from './hooks/useActivateProductVariant';
import type { ActivateProductVariantDialogProps } from './types';

export const ActivateProductVariantDialog = ({
  onOpenChange,
  open,
  productId,
  variant,
}: ActivateProductVariantDialogProps) => {
  const { handleActivate, isActivating } = useActivateProductVariant({
    onActivated: () => {
      onOpenChange(false);
    },
    productId,
    variantId: variant.id,
    variantName: variant.name,
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isActivating) {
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
              <Dialog.Title>Activate variant</Dialog.Title>
            </Dialog.Header>

            <Dialog.Content>
              <div className="flex flex-col gap-[var(--space-2)]">
                <Typography variant="body1">
                  Are you sure you want to activate{' '}
                  <strong>{variant.name}</strong>? Once active, this variant can
                  be supplied and sold.
                </Typography>
                <Typography variant="body1">
                  <strong>
                    This action cannot be undone, and variant details will no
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
