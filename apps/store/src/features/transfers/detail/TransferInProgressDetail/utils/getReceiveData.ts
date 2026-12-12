import type { AcceptTransferEntryData } from '@/lib/client/api/transfers';
import type {
  TransferDetails,
  TransferEntry,
} from '@/lib/domain/transfers/types';
import type {
  ReceivedTransferEntry,
  ReceiveSurplusUnitCost,
  ReceiveTransferEntryFormValues,
  ReceiveTransferFormValues,
} from '../types';
import { getReceivedDifference } from '../../TransferReceivedDifference';

/** Pairs each received quantity with its transfer entry by entry id. */
export const getReceivedTransferEntries = (
  transferEntries: TransferEntry[],
  receivedEntries: ReceiveTransferEntryFormValues[]
): ReceivedTransferEntry[] =>
  receivedEntries.flatMap(({ entryId, receivedQuantity }) => {
    const entry = transferEntries.find(({ id }) => id === entryId);

    return entry && receivedQuantity !== undefined
      ? [{ entry, receivedQuantity }]
      : [];
  });

export const getReceiveTransferEntries = (
  transfer: TransferDetails,
  value: ReceiveTransferFormValues,
  surplusUnitCosts: ReceiveSurplusUnitCost[] = []
): AcceptTransferEntryData[] => {
  const receivedByEntryId = new Map(
    value.entries.map((entry) => [entry.entryId, entry.receivedQuantity])
  );
  const surplusUnitCostByEntryId = new Map(
    surplusUnitCosts.map((item) => [item.entryId, item.surplusUnitCost])
  );

  return transfer.transferEntries.map((entry) => {
    const surplusUnitCost = surplusUnitCostByEntryId.get(entry.id);

    return {
      transferEntryId: entry.id,
      sentQuantity: entry.quantity,
      // Submit validation guarantees a received quantity for every entry.
      receivedQuantity: receivedByEntryId.get(entry.id) ?? 0,
      ...(surplusUnitCost === undefined ? {} : { surplusUnitCost }),
    };
  });
};

export const hasReceivedDifference = (entries: AcceptTransferEntryData[]) =>
  entries.some(
    (entry) =>
      getReceivedDifference(entry.sentQuantity, entry.receivedQuantity) !== 0
  );
