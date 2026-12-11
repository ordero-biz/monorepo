'use client';

import { useToastManager } from '@ordero/ui';
import { useForm } from '@tanstack/react-form';
import { useState } from 'react';
import type { TransferDetails } from '@/lib/domain/transfers/types';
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
import { submitReceiveTransfer } from '../utils/submitAction';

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
    entryId: entry.id,
    receivedQuantity: undefined,
  })),
});

export const useReceiveTransferForm = ({
  transfer,
  onConfirmRequired,
  onDifferencesFound,
  onReceived,
}: UseReceiveTransferFormArgs) => {
  const { add: addToast } = useToastManager();
  const [pendingIntent, setPendingIntent] =
    useState<ReceiveTransferSubmitIntent | null>(null);
  const form = useForm({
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

  const submit = async (
    intent: ReceiveTransferSubmitIntent,
    surplusUnitCosts?: ReceiveSurplusUnitCost[]
  ) => {
    if (form.state.isSubmitting) {
      return;
    }

    setPendingIntent(intent);
    try {
      await form.handleSubmit({ intent, surplusUnitCosts });
    } finally {
      setPendingIntent(null);
    }
  };

  return { form, submit, pendingIntent };
};
