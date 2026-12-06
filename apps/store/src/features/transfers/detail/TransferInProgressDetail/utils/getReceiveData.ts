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
): AcceptTransferEntryData[] =>
  getReceivedTransferEntries(transfer.transferEntries, value.entries).map(
    ({ entry, receivedQuantity }) => {
      const surplusUnitCost = surplusUnitCosts.find(
        ({ entryId }) => entryId === entry.id
      )?.surplusUnitCost;

      return {
        transferEntryId: entry.id,
        sentQuantity: entry.quantity,
        receivedQuantity,
        ...(surplusUnitCost === undefined ? {} : { surplusUnitCost }),
      };
    }
  );

export const hasReceivedDifference = (entries: AcceptTransferEntryData[]) =>
  entries.some((entry) => entry.receivedQuantity !== entry.sentQuantity);
