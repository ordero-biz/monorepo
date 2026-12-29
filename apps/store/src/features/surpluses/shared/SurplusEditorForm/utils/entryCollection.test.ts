import { createEmptySurplusEntry } from './entries';
import { mapSurplusFieldErrors } from './entryCollection';

describe('mapSurplusFieldErrors', () => {
  it.each([
    ['quantity', 'quantity'],
    ['unitCost', 'unitCost'],
    ['comment', 'comment'],
    ['productVariantId', 'productVariant'],
    ['unitOfMeasurementId', 'unitOfMeasurement'],
  ])('maps dotted and bracketed %s errors past omitted rows', (backendField, formField) => {
    expect(
      mapSurplusFieldErrors({
        fieldErrors: {
          [`surplusEntries.0.${backendField}`]: 'First submitted row error',
          [`surplusEntries[1].${backendField}`]: 'Second submitted row error',
        },
        submittedEntryIds: ['first', 'second'],
        currentEntries: [
          createEmptySurplusEntry('blank-before'),
          createEmptySurplusEntry('first'),
          createEmptySurplusEntry('blank-between'),
          createEmptySurplusEntry('second'),
          createEmptySurplusEntry('blank-after'),
        ],
      })
    ).toMatchObject({
      surplusEntries: {
        cells: new Map([
          [`first.${formField}`, 'First submitted row error'],
          [`second.${formField}`, 'Second submitted row error'],
        ]),
      },
    });
  });

  it('uses row identity when current rows have moved', () => {
    expect(
      mapSurplusFieldErrors({
        fieldErrors: {
          'surplusEntries[0].quantity': 'First row error',
          'surplusEntries.1.unitCost': 'Second row error',
        },
        submittedEntryIds: ['first', 'second'],
        currentEntries: [
          createEmptySurplusEntry('second'),
          createEmptySurplusEntry('first'),
        ],
      })
    ).toMatchObject({
      surplusEntries: {
        cells: new Map([
          ['first.quantity', 'First row error'],
          ['second.unitCost', 'Second row error'],
        ]),
      },
    });
  });

  it('does not attach errors for removed or unknown submitted rows to remaining rows', () => {
    expect(
      mapSurplusFieldErrors({
        fieldErrors: {
          'surplusEntries[0].quantity': 'Removed row error',
          'surplusEntries[1].quantity': 'Remaining row error',
          'surplusEntries[2].quantity': 'Unknown row error',
        },
        submittedEntryIds: ['removed', 'remaining'],
        currentEntries: [
          createEmptySurplusEntry('remaining'),
          createEmptySurplusEntry('new'),
        ],
      })
    ).toMatchObject({
      surplusEntries: {
        cells: new Map([['remaining.quantity', 'Remaining row error']]),
      },
    });
  });

  it('preserves surplus and collection errors and maps top-level selection IDs', () => {
    expect(
      mapSurplusFieldErrors({
        fieldErrors: {
          warehouseId: 'Warehouse error',
          surplusNumber: 'Number error',
          comment: 'Comment error',
          surplusEntries: 'Collection error',
          'surplusEntries.0': 'Row error',
        },
        submittedEntryIds: ['row'],
        currentEntries: [
          createEmptySurplusEntry('blank'),
          createEmptySurplusEntry('row'),
        ],
      })
    ).toEqual({
      warehouse: 'Warehouse error',
      surplusNumber: 'Number error',
      comment: 'Comment error',
      surplusEntries: {
        cells: new Map(),
        collection: ['Collection error'],
        rows: new Map([['row', ['Row error']]]),
      },
    });
  });

  it('returns no field errors when the backend provides none', () => {
    expect(
      mapSurplusFieldErrors({ submittedEntryIds: [], currentEntries: [] })
    ).toEqual({});
  });
});
