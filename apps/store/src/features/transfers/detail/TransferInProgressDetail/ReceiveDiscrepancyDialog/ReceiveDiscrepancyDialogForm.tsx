'use client';

import { Dialog } from '@ordero/ui';
import { useTransferSurplusPreviewQuery } from '@/lib/hooks/transfers/useTransferSurplusPreviewQuery';
import { useReceiveDiscrepancyForm } from './hooks/useReceiveDiscrepancyForm';
import { ReceiveDiscrepancyDialogFormContent } from './ReceiveDiscrepancyDialogFormContent';
import type { ReceiveDiscrepancyDialogFormProps } from './types';
import { getPreviewEntries } from './utils/getPreviewEntries';

// Mounted only while the dialog is open, so every opening starts with fresh
// form defaults derived from the current discrepancies.
export const ReceiveDiscrepancyDialogForm = ({
  transferId,
  discrepancies,
  disabled,
  onConfirm,
}: ReceiveDiscrepancyDialogFormProps) => {
  const { data: surplusPreviews, isFetching } = useTransferSurplusPreviewQuery(
    transferId,
    getPreviewEntries(discrepancies.surpluses)
  );
  const isSurplusPreviewLoading = isFetching && !surplusPreviews;
  const { form } = useReceiveDiscrepancyForm({
    discrepancies,
    surplusPreviews,
    onConfirm,
  });

  return (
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
          Received quantities differ from what was sent
        </Dialog.Title>
        <Dialog.Description>
          The transfer will be completed as sent, and a discrepancy act will be
          created for the items below.
        </Dialog.Description>
      </Dialog.Header>

      <ReceiveDiscrepancyDialogFormContent
        discrepancies={discrepancies}
        disabled={disabled}
        form={form}
        isSurplusPreviewLoading={isSurplusPreviewLoading}
        surplusPreviews={surplusPreviews}
        transferId={transferId}
      />
    </form>
  );
};
