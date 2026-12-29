import { createEmptyLossEntry } from './utils/entries';
import {
  validateLossEntryField,
  validateLossNumber,
  validateLossWarehouse,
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

describe('loss validations', () => {
  it('requires a warehouse and a loss number of at most 100 characters', () => {
    expect(validateLossWarehouse({ value: null })).toBe('Select a warehouse');
    expect(
      validateLossWarehouse({
        value: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
      })
    ).toBeUndefined();
    expect(validateLossNumber({ value: '  ' })).toBe('Loss number is required');
    expect(validateLossNumber({ value: 'x'.repeat(101) })).toBe(
      'Loss number must be at most 100 characters'
    );
    expect(validateLossNumber({ value: 'LOS-001' })).toBeUndefined();
  });

  it('skips the blank placeholder row', () => {
    const value = createEmptyLossEntry('blank');

    expect(
      validateLossEntryField({ value, field: 'stockItem' })
    ).toBeUndefined();
    expect(
      validateLossEntryField({ value, field: 'quantity' })
    ).toBeUndefined();
  });

  it('requires a product and a positive quantity within three decimals', () => {
    const value = { ...createEmptyLossEntry('row'), quantity: 1 };

    expect(validateLossEntryField({ value, field: 'stockItem' })).toBe(
      'Select a product'
    );
    expect(
      validateLossEntryField({
        value: { ...value, stockItem, quantity: undefined },
        field: 'quantity',
      })
    ).toBe('Quantity is required');
    expect(
      validateLossEntryField({
        value: { ...value, stockItem, quantity: 0 },
        field: 'quantity',
      })
    ).toBe('Quantity must be greater than 0');
    expect(
      validateLossEntryField({
        value: { ...value, stockItem, quantity: 1.2345 },
        field: 'quantity',
      })
    ).toBe('Quantity must have at most 3 decimal places');
  });

  it('limits the quantity to the known available stock', () => {
    const value = { ...createEmptyLossEntry('row'), stockItem };

    expect(
      validateLossEntryField({
        value: { ...value, quantity: 121 },
        field: 'quantity',
      })
    ).toBe('Only 120 available');
    expect(
      validateLossEntryField({
        value: { ...value, quantity: 120 },
        field: 'quantity',
      })
    ).toBeUndefined();
    expect(
      validateLossEntryField({
        value: {
          ...value,
          stockItem: { ...stockItem, available: undefined },
          quantity: 500,
        },
        field: 'quantity',
      })
    ).toBeUndefined();
  });
});
