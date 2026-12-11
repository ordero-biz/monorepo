'use client';

import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import type {
  ReceiveTransferFormValues,
  ReceiveTransferSubmitIntent,
  UseReceiveTransferFormArgs,
} from '../types';
import {
  getReceiveTransferEntries,
  hasReceivedDifference,
} from '../utils/getReceiveData';
import { submitReceiveTransfer } from '../utils/submitAction';

type ReceiveTransferSubmitMeta = { intent: ReceiveTransferSubmitIntent };

const defaultSubmitMeta: ReceiveTransferSubmitMeta = { intent: 'review' };

const getReceiveTransferFormDefaults = (
  transfer: TransferDetails
): ReceiveTransferFormValues => ({
  // Received starts empty, so the receiver has to count every entry.
  entries: transfer.transferEntries.map((entry) => ({
    entryId: entry.id,
    receivedQuantity: undefined,
  })),
});

export const useReceiveTransferForm = ({
  transfer,
  onConfirmRequired,
  onReceived,
}: UseReceiveTransferFormArgs) => {
  const { add: addToast } = useToastManager();
  const [pendingIntent, setPendingIntent] =
    useState<ReceiveTransferSubmitIntent | null>(null);
  const form = useForm({
    defaultValues: getReceiveTransferFormDefaults(transfer),
    onSubmitMeta: defaultSubmitMeta,
    onSubmit: async ({ value, meta }) => {
      const transferEntries = getReceiveTransferEntries(transfer, value);

      if (hasReceivedDifference(transferEntries)) {
        // Receiving with shortages or surpluses ships separately.
        addToast({
          description:
            'Receiving with quantity differences is not available yet.',
          type: 'info',
        });
        return;
      }

      if (meta.intent === 'review') {
        onConfirmRequired();
        return;
      }

      const result = await submitReceiveTransfer({
        transferId: transfer.id,
        transferEntries,
      });

      if (!result.ok) {
        addToast({
          description:
            result.error.message || 'Could not receive the transfer.',
          type: 'error',
        });
        return;
      }

      addToast({
        description: 'Transfer received. Products were added to stock.',
        type: 'success',
      });

      await onReceived(result.data);
    },
  });

  const submit = async (intent: ReceiveTransferSubmitIntent) => {
    if (form.state.isSubmitting) {
      return;
    }

    setPendingIntent(intent);
    try {
      await form.handleSubmit({ intent });
    } finally {
      setPendingIntent(null);
    }
  };

  return { form, submit, pendingIntent };
};
