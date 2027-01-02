import { createEmptyInventoryCountEntry } from './entries';
import { mapInventoryCountFieldErrors } from './entryCollection';

describe('mapInventoryCountFieldErrors', () => {
  it.each([
    ['actualQuantity', 'actualQuantity'],
    ['comment', 'comment'],
    ['productVariantId', 'stockItem'],
  ])('maps %s errors past omitted rows', (backendField, formField) => {
    expect(
      mapInventoryCountFieldErrors({
        fieldErrors: {
          [`inventoryCountEntries[1].${backendField}`]:
            'Second submitted row error',
        },
        submittedEntryIds: ['first', 'second'],
        currentEntries: [
          createEmptyInventoryCountEntry('blank-before'),
          createEmptyInventoryCountEntry('first'),
          createEmptyInventoryCountEntry('blank-between'),
          createEmptyInventoryCountEntry('second'),
        ],
      })
    ).toEqual({
      inventoryCountEntries: {
        cells: new Map([[`second.${formField}`, 'Second submitted row error']]),
        rows: new Map(),
        collection: [],
      },
    });
  });

  it('maps top-level fields and tolerates missing field errors', () => {
    expect(
      mapInventoryCountFieldErrors({
        fieldErrors: {
          warehouseId: 'Inactive',
          inventoryCountNumber: 'Too long',
        },
        submittedEntryIds: [],
        currentEntries: [],
      })
    ).toEqual({ warehouse: 'Inactive', inventoryCountNumber: 'Too long' });
    expect(
      mapInventoryCountFieldErrors({
        submittedEntryIds: [],
        currentEntries: [],
      })
    ).toEqual({});
  });
});
