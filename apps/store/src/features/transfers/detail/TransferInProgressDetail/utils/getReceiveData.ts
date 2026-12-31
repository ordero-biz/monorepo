import type { AcceptTransferEntryData } from '@/lib/client/api/transfers';
import type {
  TransferDetails,
  TransferEntry,
} from '@/lib/domain/transfers/types';
import { getReceivedDifference } from '../../TransferReceivedDifference';
import type {
  ReceivedTransferEntry,
  ReceiveSurplusUnitCost,
  ReceiveTransferEntryFormValues,
  ReceiveTransferFormValues,
} from '../types';

/** Pairs each received quantity with its transfer entry by entry id. */
export const getReceivedTransferEntries = (
  transferEntries: TransferEntry[],
  receivedEntries: ReceiveTransferEntryFormValues[]
): ReceivedTransferEntry[] => {
  const byId = new Map(
    transferEntries.map((entry) => [String(entry.id), entry])
  );
  return receivedEntries.flatMap(({ clientId, receivedQuantity }) => {
    const entry = byId.get(clientId);

    return entry && receivedQuantity !== undefined
      ? [{ entry, receivedQuantity }]
      : [];
  });
};

export const getReceiveTransferEntries = (
  transfer: TransferDetails,
  value: ReceiveTransferFormValues,
  surplusUnitCosts: ReceiveSurplusUnitCost[] = []
): AcceptTransferEntryData[] => {
  const receivedByEntryId = new Map(
    value.entries.map((entry) => [entry.clientId, entry.receivedQuantity])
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
      receivedQuantity: receivedByEntryId.get(String(entry.id)) ?? 0,
      ...(surplusUnitCost === undefined ? {} : { surplusUnitCost }),
    };
  });
};

export const hasReceivedDifference = (entries: AcceptTransferEntryData[]) =>
  entries.some(
    (entry) =>
      getReceivedDifference(entry.sentQuantity, entry.receivedQuantity) !== 0
  );
