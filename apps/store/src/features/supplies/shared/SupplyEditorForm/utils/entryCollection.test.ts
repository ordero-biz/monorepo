import {
  entryMessage,
  isEntryErrors,
} from '@/features/product-entries/entryCollection';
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
    const channels = { onChange, onSubmit: fields.supplyEntries };
    expect(entryMessage(channels, 'a.quantity')).toBe('Rejected quantity');
    expect(entryMessage(channels, 'a.productVariant')).toBe('Select a product');
  });

  it('retains collection-only errors and ignores unrelated error shapes', () => {
    const { supplyEntries } = mapSupplyFieldErrors({
      fieldErrors: { supplyEntries: 'Empty' },
      submittedEntryIds: [],
      currentEntries: [],
    });
    expect(isEntryErrors(supplyEntries)).toBe(true);
    expect(
      entryMessage({ onSubmit: supplyEntries }, 'a.quantity')
    ).toBeUndefined();
    expect(isEntryErrors({ cells: new Map(), rows: new Map() })).toBe(false);
    expect(isEntryErrors(null)).toBe(false);
    expect(isEntryErrors('Other error')).toBe(false);
  });
});
