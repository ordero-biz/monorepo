'use client';

import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import { createCollectionBlurStore } from '@/lib/components/EditableCollection';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import { getApiErrorMessage, isApiConflict } from '@/lib/utils/apiError';
import type {
  ReceiveSurplusUnitCost,
  ReceiveTransferFormValues,
  ReceiveTransferSubmitIntent,
  UseReceiveTransferFormArgs,
} from '../types';
import {
  getReceiveTransferEntries,
  hasReceivedDifference,
} from '../utils/getReceiveData';
import {
  submitReceiveReturn,
  submitReceiveTransfer,
} from '../utils/submitAction';

type ReceiveTransferSubmitMeta = {
  intent: ReceiveTransferSubmitIntent;
  surplusUnitCosts?: ReceiveSurplusUnitCost[];
};

const defaultSubmitMeta: ReceiveTransferSubmitMeta = { intent: 'review' };

const getReceiveTransferFormDefaults = (
  transfer: TransferDetails
): ReceiveTransferFormValues => ({
  // Received starts empty, so the receiver has to count every entry.
  entries: transfer.transferEntries.map((entry) => ({
    clientId: String(entry.id),
    receivedQuantity: undefined,
  })),
});

export const useReceiveTransferForm = ({
  transfer,
  onConfirmRequired,
  onDifferencesFound,
  onReceived,
  onConflict,
}: UseReceiveTransferFormArgs) => {
  const { add: addToast } = useToastManager();
  const isReturn = transfer.status === TRANSFER_STATUS.REJECTED;
  const [pendingIntent, setPendingIntent] =
    useState<ReceiveTransferSubmitIntent | null>(null);
  const [blurredFields] = useState(createCollectionBlurStore);
  const form = useForm({
    canSubmitWhenInvalid: true,
    defaultValues: getReceiveTransferFormDefaults(transfer),
    onSubmitMeta: defaultSubmitMeta,
    onSubmit: async ({ value, meta }) => {
      const transferEntries = getReceiveTransferEntries(
        transfer,
        value,
        meta.surplusUnitCosts
      );

      if (meta.intent === 'review') {
        if (hasReceivedDifference(transferEntries)) {
          onDifferencesFound(value);
        } else {
          onConfirmRequired();
        }
        return;
      }

      const hasMissingSurplusCost = transferEntries.some(
        ({ sentQuantity, receivedQuantity, surplusUnitCost }) =>
          receivedQuantity > sentQuantity && surplusUnitCost === undefined
      );

      if (hasMissingSurplusCost) {
        addToast({
          description: 'Set a unit price for every surplus before receiving.',
          type: 'error',
        });
        return;
      }

      const submitReceipt = isReturn
        ? submitReceiveReturn
        : submitReceiveTransfer;
      const result = await submitReceipt({
        transferId: transfer.id,
        transferEntries,
      });

      if (!result.ok) {
        addToast({
          description:
            getApiErrorMessage(result.error) ||
            `Could not receive the ${isReturn ? 'return' : 'transfer'}.`,
          type: 'error',
        });

        if (isApiConflict(result)) {
          await onConflict?.();
        }

        return;
      }

      addToast({
        description: isReturn
          ? 'Return received. Products were added back to stock.'
          : 'Transfer received. Products were added to stock.',
        type: 'success',
      });

      await onReceived(result.data);
    },
  });

  const submit = async (
    intent: ReceiveTransferSubmitIntent,
    surplusUnitCosts?: ReceiveSurplusUnitCost[]
  ) => {
    if (form.state.isSubmitting) {
      return;
    }

    blurredFields.actions.recordSubmission(form.state.values.entries);
    setPendingIntent(intent);
    try {
      await form.handleSubmit({ intent, surplusUnitCosts });
    } finally {
      setPendingIntent(null);
    }
  };

  const matchAllSent = () => {
    if (form.state.isSubmitting) return;
    // One collection write revalidates all counts, including prior required errors.
    form.setFieldValue(
      'entries',
      transfer.transferEntries.map((entry) => ({
        clientId: String(entry.id),
        receivedQuantity: entry.quantity,
      }))
    );
  };

  return { form, submit, pendingIntent, blurredFields, matchAllSent };
};
