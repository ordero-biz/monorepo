import type { TransferEntryCount } from '@/lib/domain/transfers/types';
import type { ReceiveDiscrepancy } from '../../types';

export const getPreviewEntries = (
  discrepancies: ReceiveDiscrepancy[]
): TransferEntryCount[] =>
  discrepancies.map(({ entry, receivedQuantity }) => ({
    transferEntryId: entry.id,
    dispatchedQuantity: entry.quantity,
    receivedQuantity,
  }));
