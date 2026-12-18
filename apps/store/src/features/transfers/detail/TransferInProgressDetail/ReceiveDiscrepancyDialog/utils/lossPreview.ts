import type {
  TransferEntryCount,
  TransferLossAllocation,
} from '@/lib/domain/transfers/types';
import type { ReceiveDiscrepancy } from '../../types';
import type { LossUnitCost } from '../types';

export const getLossPreviewEntries = (
  losses: ReceiveDiscrepancy[]
): TransferEntryCount[] =>
  losses.map(({ entry, receivedQuantity }) => ({
    transferEntryId: entry.id,
    dispatchedQuantity: entry.quantity,
    receivedQuantity,
  }));

/** Merges lots with the same unit cost, keeping the dispatch order. */
export const getLossUnitCosts = (
  lossAllocations: TransferLossAllocation[]
): LossUnitCost[] => {
  const quantityByUnitCost = new Map<number, number>();

  for (const { unitCost, missingQuantity } of lossAllocations) {
    quantityByUnitCost.set(
      unitCost,
      (quantityByUnitCost.get(unitCost) ?? 0) + missingQuantity
    );
  }

  return Array.from(quantityByUnitCost, ([unitCost, quantity]) => ({
    unitCost,
    quantity,
  }));
};
