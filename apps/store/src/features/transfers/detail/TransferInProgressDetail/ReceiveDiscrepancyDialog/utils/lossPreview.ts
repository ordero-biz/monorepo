import type { TransferLossAllocation } from '@/lib/domain/transfers/types';
import type { LossUnitCost } from '../types';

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
