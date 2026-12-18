import { createEmptyLossEntry } from './entries';
import { mapLossFieldErrors } from './mapLossFieldErrors';

describe('mapLossFieldErrors', () => {
  it.each([
    ['quantity', 'quantity'],
    ['comment', 'comment'],
    ['productVariantId', 'stockItem'],
    ['unitOfMeasurementId', 'stockItem'],
  ])('maps dotted and bracketed %s errors past omitted rows', (backendField, formField) => {
    expect(
      mapLossFieldErrors({
        fieldErrors: {
          [`lossEntries.0.${backendField}`]: 'First submitted row error',
          [`lossEntries[1].${backendField}`]: 'Second submitted row error',
        },
        submittedEntryIds: ['first', 'second'],
        currentEntries: [
          createEmptyLossEntry('blank-before'),
          createEmptyLossEntry('first'),
          createEmptyLossEntry('blank-between'),
          createEmptyLossEntry('second'),
        ],
      })
    ).toEqual({
      [`lossEntries[1].${formField}`]: 'First submitted row error',
      [`lossEntries[3].${formField}`]: 'Second submitted row error',
    });
  });

  it('does not attach errors for removed or unknown submitted rows to remaining rows', () => {
    expect(
      mapLossFieldErrors({
        fieldErrors: {
          'lossEntries[0].quantity': 'Removed row error',
          'lossEntries[1].quantity': 'Remaining row error',
          'lossEntries[2].quantity': 'Unknown row error',
        },
        submittedEntryIds: ['removed', 'remaining'],
        currentEntries: [createEmptyLossEntry('remaining')],
      })
    ).toEqual({
      'lossEntries[0].quantity': 'Remaining row error',
    });
  });

  it('maps top-level fields and tolerates missing field errors', () => {
    expect(
      mapLossFieldErrors({
        fieldErrors: { warehouseId: 'Inactive', lossNumber: 'Too long' },
        submittedEntryIds: [],
        currentEntries: [],
      })
    ).toEqual({ warehouse: 'Inactive', lossNumber: 'Too long' });
    expect(
      mapLossFieldErrors({ submittedEntryIds: [], currentEntries: [] })
    ).toEqual({});
  });
});
