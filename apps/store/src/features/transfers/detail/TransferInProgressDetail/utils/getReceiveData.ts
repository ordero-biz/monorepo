import type { AcceptTransferEntryData } from '@/lib/client/api/transfers';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import type { ReceiveTransferFormValues } from '../types';

export const getReceiveTransferEntries = (
  transfer: TransferDetails,
  value: ReceiveTransferFormValues
): AcceptTransferEntryData[] => {
  const receivedByEntryId = new Map(
    value.entries.map((entry) => [entry.entryId, entry.receivedQuantity])
  );

  return transfer.transferEntries.map((entry) => ({
    transferEntryId: entry.id,
    sentQuantity: entry.quantity,
    // Submit validation guarantees a received quantity for every entry.
    receivedQuantity: receivedByEntryId.get(entry.id) ?? 0,
  }));
};

export const hasReceivedDifference = (entries: AcceptTransferEntryData[]) =>
  entries.some((entry) => entry.receivedQuantity !== entry.sentQuantity);
