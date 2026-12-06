'use client';

import { Dialog } from '@ordero/ui';
import {
  getReceiveDiscrepancyFormDefaults,
  useReceiveDiscrepancyForm,
} from './hooks/useReceiveDiscrepancyForm';
import { ReceiveDiscrepancyDialogFormContent } from './ReceiveDiscrepancyDialogFormContent';
import type { ReceiveDiscrepancyDialogProps } from './types';

export const ReceiveDiscrepancyDialog = ({
  discrepancies,
  disabled,
  open,
  onOpenChange,
  onConfirm,
}: ReceiveDiscrepancyDialogProps) => {
  const { form } = useReceiveDiscrepancyForm({
    discrepancies,
    onConfirm: (surplusUnitCosts) => {
      // Reset on confirm too, so a retry after a failed receive starts from
      // the new discrepancies instead of stale prices.
      handleOpenChange(false);
      onConfirm(surplusUnitCosts);
    },
  });

  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);

    if (!nextOpen) {
      form.reset(getReceiveDiscrepancyFormDefaults(discrepancies));
    }
  };

  return (
    <Dialog.Root onOpenChange={handleOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Viewport>
          <Dialog.Popup size="md">
            <form
              className="flex min-h-0 flex-col"
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                form.handleSubmit();
              }}
            >
              <Dialog.Header>
                <Dialog.Title>
                  Received quantities differ from the plan
                </Dialog.Title>
                <Dialog.Description>
                  The transfer will be posted on plan, and a discrepancy act
                  will be created for the items below.
                </Dialog.Description>
              </Dialog.Header>

              <ReceiveDiscrepancyDialogFormContent
                discrepancies={discrepancies}
                disabled={disabled}
                form={form}
              />
            </form>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
