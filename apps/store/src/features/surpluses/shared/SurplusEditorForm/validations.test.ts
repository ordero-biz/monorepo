import type { SurplusEntryFormValues, SurplusFormValues } from './types';
import {
  createEmptySurplusEntry,
  getSurplusFormDefaults,
} from './utils/entries';
import {
  validateSurplusEntryField,
  validateSurplusNumber,
  validateSurplusWarehouse,
} from './validations';

const completeEntry: SurplusEntryFormValues = {
  ...createEmptySurplusEntry('new-1'),
  productVariant: { id: 11, name: 'Jasmine Rice 5kg', sku: 'RICE-5KG' },
  unitOfMeasurement: { id: 2, name: 'Bag', symbol: 'bag', status: 'ACTIVE' },
  quantity: 20,
  unitCost: 28,
  comment: ' New batch ',
};

const validForm = (): SurplusFormValues => ({
  ...getSurplusFormDefaults(),
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  surplusNumber: 'SUR-001',
});

describe('surplus validation', () => {
  it('requires a warehouse and a nonblank surplus number', () => {
    expect(validateSurplusWarehouse({ value: null })).toBe(
      'Select a warehouse'
    );
    expect(validateSurplusNumber({ value: '  ' })).toBe(
      'Surplus number is required'
    );
    expect(validateSurplusNumber({ value: ' SUR-001 ' })).toBeUndefined();
    expect(
      validateSurplusWarehouse({ value: validForm().warehouse })
    ).toBeUndefined();
  });

  it.each([
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ])('rejects invalid selection IDs (%s)', (id) => {
    const value = { id, name: 'Invalid', status: 'ACTIVE' as const };
    expect(validateSurplusWarehouse({ value })).toBe('Select a warehouse');
  });

  it.each([
    null,
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ])('requires a valid product ID in a populated entry (%s)', (id) => {
    expect(
      validateSurplusEntryField({
        value: {
          ...completeEntry,
          productVariant: id === null ? null : { id, name: 'Invalid', sku: '' },
        },
        field: 'productVariant',
      })
    ).toBe('Select a product');
  });

  it.each([
    null,
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
  ])('requires a valid unit ID in a populated entry (%s)', (id) => {
    expect(
      validateSurplusEntryField({
        value: {
          ...completeEntry,
          unitOfMeasurement:
            id === null ? null : { id, name: 'Invalid', status: 'ACTIVE' },
        },
        field: 'unitOfMeasurement',
      })
    ).toBe('Select a unit');
  });

  it.each([
    undefined,
    0,
    -1,
    Infinity,
    Number.NaN,
  ])('rejects invalid quantities (%s)', (quantity) => {
    expect(
      validateSurplusEntryField({
        value: { ...completeEntry, quantity },
        field: 'quantity',
      })
    ).toBe(
      quantity === undefined
        ? 'Quantity is required'
        : 'Quantity must be greater than 0'
    );
  });

  it.each([
    0.123, 0.5, 1.5, 20,
  ])('accepts positive finite quantities (%s)', (quantity) => {
    expect(
      validateSurplusEntryField({
        value: { ...completeEntry, quantity },
        field: 'quantity',
      })
    ).toBeUndefined();
  });

  it('rejects quantities with more than 3 decimal places', () => {
    expect(
      validateSurplusEntryField({
        value: { ...completeEntry, quantity: 1.2345 },
        field: 'quantity',
      })
    ).toBe('Quantity must have at most 3 decimal places');
  });

  it.each([
    undefined,
    -1,
    Infinity,
    Number.NaN,
  ])('rejects invalid prices (%s)', (unitCost) => {
    expect(
      validateSurplusEntryField({
        value: { ...completeEntry, unitCost },
        field: 'unitCost',
      })
    ).toBe(
      unitCost === undefined
        ? 'Unit price is required'
        : 'Unit price must be 0 or greater'
    );
  });

  it.each([
    0, 1.25, 2,
  ])('accepts nonnegative finite prices (%s)', (unitCost) => {
    expect(
      validateSurplusEntryField({
        value: { ...completeEntry, unitCost },
        field: 'unitCost',
      })
    ).toBeUndefined();
  });

  it.each([
    ['productVariant', 'Select a product'],
    ['unitOfMeasurement', 'Select a unit'],
    ['quantity', 'Quantity is required'],
    ['unitCost', 'Unit price is required'],
  ] as const)('makes %s optional for blank rows and required for populated rows', (field, message) => {
    const blank = {
      ...createEmptySurplusEntry('blank'),
      comment: ' ',
      quantity: undefined,
      unitCost: undefined,
    };
    expect(validateSurplusEntryField({ value: blank, field })).toBeUndefined();
    expect(
      validateSurplusEntryField({ value: { ...blank, comment: 'Note' }, field })
    ).toBe(message);
    expect(
      validateSurplusEntryField({ value: completeEntry, field })
    ).toBeUndefined();
  });
});
