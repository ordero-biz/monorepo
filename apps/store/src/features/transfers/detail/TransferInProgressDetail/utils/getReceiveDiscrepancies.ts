import type { TransferEntry } from '@/lib/domain/transfers/types';
import { getReceivedDifference } from '../../TransferReceivedDifference';
import type {
  ReceiveDiscrepancies,
  ReceiveTransferEntryFormValues,
} from '../types';
import { getReceivedTransferEntries } from './getReceiveData';

export const getReceiveDiscrepancies = (
  transferEntries: TransferEntry[],
  receivedEntries: ReceiveTransferEntryFormValues[]
): ReceiveDiscrepancies => {
  const discrepancies: ReceiveDiscrepancies = { surpluses: [], losses: [] };

  for (const { entry, receivedQuantity } of getReceivedTransferEntries(
    transferEntries,
    receivedEntries
  )) {
    const difference = getReceivedDifference(entry.quantity, receivedQuantity);
    if (!difference) {
      continue;
    }

    const rows =
      difference > 0 ? discrepancies.surpluses : discrepancies.losses;
    rows.push({ entry, receivedQuantity, difference });
  }

  return discrepancies;
};
