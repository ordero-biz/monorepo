import type { AcceptTransferEntryData } from '@/lib/client/api/transfers';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import type { ReceiveTransferFormValues } from '../types';

export const getReceiveTransferEntries = (
  transfer: TransferDetails,
  value: ReceiveTransferFormValues
): AcceptTransferEntryData[] =>
  transfer.transferEntries.map((entry, index) => ({
    transferEntryId: entry.id,
    sentQuantity: entry.quantity,
    // Submit validation guarantees a received quantity for every entry.
    receivedQuantity: value.entries[index]?.receivedQuantity ?? entry.quantity,
  }));

export const hasReceivedDifference = (entries: AcceptTransferEntryData[]) =>
  entries.some((entry) => entry.receivedQuantity !== entry.sentQuantity);
