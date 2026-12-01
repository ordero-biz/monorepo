'use client';

import { useForm } from '@tanstack/react-form';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import type { ReceiveTransferFormValues } from '../types';

const getReceiveTransferFormDefaults = (
  transfer: TransferDetails
): ReceiveTransferFormValues => ({
  // Received starts at the dispatched quantity, so only differences need edits.
  entries: transfer.transferEntries.map((entry) => ({
    entryId: entry.id,
    receivedQuantity: entry.quantity,
  })),
});

export const useReceiveTransferForm = (transfer: TransferDetails) =>
  useForm({ defaultValues: getReceiveTransferFormDefaults(transfer) });
