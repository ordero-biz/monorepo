import { Button, Dialog, Typography } from '@ordero/ui';
import type { ReceiveTransferDialogProps } from './types';

export const ReceiveTransferDialog = ({
  destinationWarehouseName,
  disabled,
  open,
  onOpenChange,
  onConfirm,
}: ReceiveTransferDialogProps) => (
  <Dialog.Root onOpenChange={onOpenChange} open={open}>
    <Dialog.Portal>
      <Dialog.Backdrop />
      <Dialog.Viewport>
        <Dialog.Popup size="xs">
          <Dialog.Header>
            <Dialog.Title>Receive transfer</Dialog.Title>
          </Dialog.Header>
          <Dialog.Content>
            <div className="flex flex-col gap-[var(--space-2)]">
              <Typography variant="body1">
                Are you sure you want to receive and finalize this transfer? The
                products will be added to {destinationWarehouseName} stock.
              </Typography>
              <Typography variant="body1">
                <strong>
                  This action cannot be undone. The transfer will no longer be
                  editable.
                </strong>
              </Typography>
            </div>
          </Dialog.Content>
          <Dialog.Footer closeButtonLabel="Cancel">
            <Button
              color="primary"
              disabled={disabled}
              onClick={() => {
                onOpenChange(false);
                onConfirm();
              }}
              type="button"
            >
              Receive transfer
            </Button>
          </Dialog.Footer>
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  </Dialog.Root>
);
