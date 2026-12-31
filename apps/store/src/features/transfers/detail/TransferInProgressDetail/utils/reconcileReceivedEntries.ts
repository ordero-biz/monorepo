import type { TransferEntry } from '@/lib/domain/transfers/types';
import type { ReceiveTransferEntryFormValues } from '../types';

type SentRow = TransferEntry & { clientId: string };

export const reconcileReceivedEntries = (
  previous: readonly SentRow[],
  rows: readonly SentRow[],
  current: readonly ReceiveTransferEntryFormValues[]
) => {
  const sent = new Map(previous.map((row) => [row.clientId, row]));
  const counts = new Map(current.map((entry) => [entry.clientId, entry]));
  let reviewChanged = previous.length !== rows.length;
  const forgotten: string[] = [];
  const entries = rows.map((row) => {
    const { clientId } = row;
    const prior = sent.get(clientId);
    sent.delete(clientId);
    if (
      !prior ||
      prior.productVariant.id !== row.productVariant.id ||
      prior.unitOfMeasurement.id !== row.unitOfMeasurement.id
    ) {
      reviewChanged = true;
      if (prior) forgotten.push(clientId);
      return { clientId, receivedQuantity: undefined };
    }
    if (prior.quantity !== row.quantity) reviewChanged = true;
    return counts.get(clientId) ?? { clientId, receivedQuantity: undefined };
  });
  return {
    entries,
    reviewChanged,
    forgotten: forgotten.concat([...sent.keys()]),
  };
};
