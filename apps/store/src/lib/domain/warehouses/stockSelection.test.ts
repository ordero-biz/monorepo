import { getPickedStockItemKeys, hasStockItemChanged } from './stockSelection';

const rice = {
  productVariant: { id: 11, name: 'Rice', sku: 'R', barcode: '' },
  unitOfMeasurement: { id: 4, name: 'Bag', symbol: 'bag' },
  available: 10,
};
const box = {
  ...rice,
  unitOfMeasurement: { id: 5, name: 'Box', symbol: 'box' },
};

describe('warehouse stock selection', () => {
  it('ignores empty rows and distinguishes the same product in different units', () => {
    expect(
      getPickedStockItemKeys([
        { stockItem: null },
        { stockItem: rice },
        { stockItem: box },
      ])
    ).toEqual(new Set(['11:4', '11:5']));
  });
  it('ignores availability and label refreshes but recognizes a unit change or clearing', () => {
    expect(
      hasStockItemChanged(rice, {
        ...rice,
        available: 3,
        productVariant: { ...rice.productVariant, name: 'Renamed' },
      })
    ).toBe(false);
    expect(hasStockItemChanged(rice, box)).toBe(true);
    expect(hasStockItemChanged(rice, null)).toBe(true);
    expect(hasStockItemChanged(null, null)).toBe(false);
  });
});
