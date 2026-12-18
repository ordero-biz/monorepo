'use client';

import { Dialog } from '@ordero/ui';
import { ReceiveDiscrepancyDialogForm } from './ReceiveDiscrepancyDialogForm';
import type { ReceiveDiscrepancyDialogProps } from './types';

export const ReceiveDiscrepancyDialog = ({
  transferId,
  description,
  discrepancies,
  disabled,
  open,
  onOpenChange,
  onConfirm,
}: ReceiveDiscrepancyDialogProps) => (
  <Dialog.Root onOpenChange={onOpenChange} open={open}>
    <Dialog.Portal>
      <Dialog.Backdrop />
      <Dialog.Viewport>
        <Dialog.Popup size="md">
          <ReceiveDiscrepancyDialogForm
            description={description}
            discrepancies={discrepancies}
            disabled={disabled}
            onConfirm={onConfirm}
            transferId={transferId}
          />
        </Dialog.Popup>
      </Dialog.Viewport>
    </Dialog.Portal>
  </Dialog.Root>
);
