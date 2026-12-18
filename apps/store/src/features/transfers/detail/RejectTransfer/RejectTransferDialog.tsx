'use client';

import { Dialog } from '@ordero/ui';
import { useRejectTransferForm } from './hooks/useRejectTransferForm';
import { RejectTransferFormDialogContent } from './RejectTransferFormDialogContent';
import type { RejectTransferDialogProps } from './types';

export const RejectTransferDialog = ({
  transfer,
  onRejected,
  onConflict,
  onOpenChange,
  open,
}: RejectTransferDialogProps) => {
  const { form } = useRejectTransferForm({
    transferId: transfer.id,
    onConflict,
    onRejected: async (rejectedTransfer) => {
      onOpenChange(false);
      await onRejected(rejectedTransfer);
    },
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && form.state.isSubmitting) {
      return;
    }

    onOpenChange(nextOpen);

    if (!nextOpen) {
      form.reset();
    }
  };

  return (
    <Dialog.Root onOpenChange={handleOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Viewport>
          <Dialog.Popup size="xs">
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                form.handleSubmit();
              }}
            >
              <Dialog.Header>
                <Dialog.Title>
                  Reject transfer {transfer.transferNumber}?
                </Dialog.Title>
                <Dialog.Description>
                  The products won&apos;t be added to{' '}
                  {transfer.destinationWarehouse.name} and will stay out of{' '}
                  {transfer.sourceWarehouse.name} stock until they are received
                  back there. This can&apos;t be undone.
                </Dialog.Description>
              </Dialog.Header>

              <RejectTransferFormDialogContent form={form} />
            </form>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
