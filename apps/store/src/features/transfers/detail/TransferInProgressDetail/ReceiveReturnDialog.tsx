import { useLocalization } from '@ordero/localization/react';
import { Button, Dialog } from '@ordero/ui';
import type { ReceiveReturnDialogProps } from './types';

export const ReceiveReturnDialog = ({
  transfer,
  disabled,
  open,
  onOpenChange,
  onConfirm,
}: ReceiveReturnDialogProps) => {
  const { formatNumber } = useLocalization();
  // Opens only when every received quantity equals the sent one.
  const totalQuantity = transfer.transferEntries.reduce(
    (total, entry) => total + entry.quantity,
    0
  );

  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Viewport>
          <Dialog.Popup size="xs">
            <Dialog.Header>
              <Dialog.Title>
                Receive return of {transfer.transferNumber}?
              </Dialog.Title>
              <Dialog.Description>
                The received quantities ({formatNumber(totalQuantity)}{' '}
                {totalQuantity === 1 ? 'unit' : 'units'}) will be added back to{' '}
                {transfer.sourceWarehouse.name} stock, and the transfer will be
                marked as Returned. This can&apos;t be undone.
              </Dialog.Description>
            </Dialog.Header>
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
                Receive return
              </Button>
            </Dialog.Footer>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
