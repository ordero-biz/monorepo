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
  description,
  discrepancies,
  disabled,
  onConfirm,
}: ReceiveDiscrepancyDialogFormProps) => {
  const { data: surplusPreviews, isFetching } = useTransferSurplusPreviewQuery(
    transferId,
    getPreviewEntries(discrepancies.surpluses)
  );
  const isSurplusPreviewLoading = isFetching && !surplusPreviews;
  const { form, surplusRows } = useReceiveDiscrepancyForm({
    discrepancies,
    surplusPreviews,
    onConfirm,
  });

  return (
    <form
      className="flex min-h-0 flex-col"
      noValidate
      onBlur={(event) => {
        // Per-cell blur tracks error visibility. TanStack also needs a
        // touched collection to keep reviewed prices across refetches.
        if (
          event.target instanceof HTMLInputElement &&
          event.target.name.startsWith('surpluses[') &&
          !form.state.isTouched
        ) {
          form.setFieldMeta('surpluses', (meta) => ({
            ...meta,
            isTouched: true,
          }));
        }
      }}
      onSubmit={(event) => {
        event.preventDefault();
        if (!disabled && !isSurplusPreviewLoading) form.handleSubmit();
      }}
    >
      <Dialog.Header>
        <Dialog.Title>
          Received quantities differ from what was sent
        </Dialog.Title>
        <Dialog.Description>{description}</Dialog.Description>
      </Dialog.Header>

      <ReceiveDiscrepancyDialogFormContent
        discrepancies={discrepancies}
        disabled={disabled}
        form={form}
        surplusRows={surplusRows}
        isSurplusPreviewLoading={isSurplusPreviewLoading}
        surplusPreviews={surplusPreviews}
        transferId={transferId}
      />
    </form>
  );
};
