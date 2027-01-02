import type { InventoryCountFormValues } from '../types';
import {
  createEmptyInventoryCountEntry,
  getInventoryCountEntriesCount,
  getInventoryCountEntriesPayload,
  getInventoryCountFormDefaults,
  hasOnlyBlankInventoryCountEntry,
  isBlankInventoryCountEntry,
} from './entries';

const rice = {
  productVariant: {
    id: 11,
    name: 'Jasmine Rice 5kg',
    sku: 'RICE-5KG',
    barcode: '4820019200014',
  },
  unitOfMeasurement: { id: 2, name: 'Bag', symbol: 'bag' },
  available: 120,
};

describe('inventory count entries', () => {
  it('starts a new count with one blank placeholder row', () => {
    expect(getInventoryCountFormDefaults()).toEqual({
      warehouse: null,
      inventoryCountNumber: '',
      comment: '',
      inventoryCountEntries: [
        createEmptyInventoryCountEntry('initial-placeholder'),
      ],
    });
  });

  it('treats only rows without a product, quantity, or comment as blank', () => {
    const blank = createEmptyInventoryCountEntry('a');

    expect(isBlankInventoryCountEntry(blank)).toBe(true);
    expect(isBlankInventoryCountEntry({ ...blank, comment: '  ' })).toBe(true);
    expect(isBlankInventoryCountEntry({ ...blank, actualQuantity: 0 })).toBe(
      false
    );
    expect(hasOnlyBlankInventoryCountEntry([blank])).toBe(true);
    expect(
      hasOnlyBlankInventoryCountEntry([
        blank,
        createEmptyInventoryCountEntry('b'),
      ])
    ).toBe(false);
  });

  it('builds the payload from non-blank rows and counts rows with a product', () => {
    const value: InventoryCountFormValues = {
      ...getInventoryCountFormDefaults(),
      inventoryCountEntries: [
        createEmptyInventoryCountEntry('blank'),
        {
          clientId: 'rice',
          stockItem: rice,
          actualQuantity: 0,
          comment: ' Empty shelf ',
        },
      ],
    };

    expect(getInventoryCountEntriesPayload(value)).toEqual([
      { productVariantId: 11, actualQuantity: 0, comment: 'Empty shelf' },
    ]);
    expect(getInventoryCountEntriesCount(value)).toBe(1);

    const withUncounted: InventoryCountFormValues = {
      ...value,
      inventoryCountEntries: [
        ...value.inventoryCountEntries,
        {
          clientId: 'uncounted',
          stockItem: {
            ...rice,
            productVariant: { ...rice.productVariant, id: 12 },
          },
          actualQuantity: undefined,
          comment: '',
        },
      ],
    };
    expect(getInventoryCountEntriesPayload(withUncounted)[1]).toEqual({
      productVariantId: 12,
      comment: null,
    });
    expect(getInventoryCountEntriesCount(withUncounted)).toBe(2);
  });
});
