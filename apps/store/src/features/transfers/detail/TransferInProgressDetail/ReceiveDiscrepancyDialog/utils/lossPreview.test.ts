import { getLossUnitCosts } from './lossPreview';

describe('getLossUnitCosts', () => {
  it('merges lots with the same unit cost in dispatch order', () => {
    expect(
      getLossUnitCosts([
        { missingQuantity: 2, unitCost: 10, totalLoss: 20, origin: null },
        { missingQuantity: 3, unitCost: 12, totalLoss: 36, origin: null },
        { missingQuantity: 1, unitCost: 10, totalLoss: 10, origin: null },
      ])
    ).toEqual([
      { unitCost: 10, quantity: 3 },
      { unitCost: 12, quantity: 3 },
    ]);
  });
});
