import { createEmptySupplyEntry } from './entries';
import { mapSupplyFieldErrors, validateEntries } from './entryCollection';

describe('collection errors', () => {
  const entry = { ...createEmptySupplyEntry('a'), quantity: 0 };

  it('keeps cell, row and collection messages separate', () => {
    const fields = mapSupplyFieldErrors({
      fieldErrors: {
        supplyNumber: 'Already used',
        supplyEntries: 'Review all entries',
        'supplyEntries[0]': 'Review this entry',
        'supplyEntries[0].unknown': 'Another row issue',
        'supplyEntries[0].quantity': 'Rejected quantity',
      },
      submittedEntryIds: ['a'],
      currentEntries: [entry],
    });
    expect(fields).toMatchObject({ supplyNumber: 'Already used' });
    expect(fields.supplyEntries).toEqual({
      cells: new Map([['a.quantity', 'Rejected quantity']]),
      rows: new Map([['a', ['Review this entry', 'Another row issue']]]),
      collection: ['Review all entries'],
    });
    const onChange = validateEntries({ value: [entry] });
    expect(onChange?.cells.get('a.productVariant')).toBe('Select a product');
  });

  it('retains collection-only errors', () => {
    const { supplyEntries } = mapSupplyFieldErrors({
      fieldErrors: { supplyEntries: 'Empty' },
      submittedEntryIds: [],
      currentEntries: [],
    });
    expect(supplyEntries).toEqual({
      cells: new Map(),
      rows: new Map(),
      collection: ['Empty'],
    });
  });
});
