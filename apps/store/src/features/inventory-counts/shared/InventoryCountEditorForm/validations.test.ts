import { createEmptyInventoryCountEntry } from './utils/entries';
import {
  validateInventoryCountEntryField,
  validateInventoryCountNumber,
  validateInventoryCountWarehouse,
} from './validations';

const stockItem = {
  productVariant: {
    id: 11,
    name: 'Jasmine Rice 5kg',
    sku: 'RICE',
    barcode: '',
  },
  unitOfMeasurement: { id: 2, name: 'Bag', symbol: 'bag' },
  available: 120,
};

describe('inventory count validations', () => {
  it('requires a warehouse and a count number of at most 255 characters', () => {
    expect(validateInventoryCountWarehouse({ value: null })).toBe(
      'Select a warehouse'
    );
    expect(
      validateInventoryCountWarehouse({
        value: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
      })
    ).toBeUndefined();
    expect(validateInventoryCountNumber({ value: '  ' })).toBe(
      'Count number is required'
    );
    expect(validateInventoryCountNumber({ value: 'x'.repeat(256) })).toBe(
      'Count number must be at most 255 characters'
    );
    expect(
      validateInventoryCountNumber({ value: 'x'.repeat(255) })
    ).toBeUndefined();
  });

  it('skips the blank placeholder row', () => {
    const value = createEmptyInventoryCountEntry('blank');

    expect(
      validateInventoryCountEntryField({ value, field: 'stockItem' })
    ).toBeUndefined();
    expect(
      validateInventoryCountEntryField({ value, field: 'actualQuantity' })
    ).toBeUndefined();
  });

  it('requires a product for a counted quantity, including zero', () => {
    const value = {
      ...createEmptyInventoryCountEntry('row'),
      actualQuantity: 0,
    };

    expect(
      validateInventoryCountEntryField({ value, field: 'stockItem' })
    ).toBe('Select a product');
  });

  it.each([
    [undefined, undefined],
    [-1, 'Quantity must be 0 or greater'],
    [1.5, 'Quantity must be a whole number'],
    [0, undefined],
    [500, undefined],
  ])('validates a counted quantity of %s', (actualQuantity, message) => {
    expect(
      validateInventoryCountEntryField({
        value: {
          ...createEmptyInventoryCountEntry('row'),
          stockItem,
          actualQuantity,
        },
        field: 'actualQuantity',
      })
    ).toBe(message);
  });
});
