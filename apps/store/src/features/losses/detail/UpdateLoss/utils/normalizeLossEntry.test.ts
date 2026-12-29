import type { LossEntryFormValues } from '../../../shared/LossEditorForm/types';
import { normalizeLossEntry } from './normalizeLossEntry';

const entry = {
  clientId: 'local-1',
  stockItem: {
    productVariant: { id: 1, name: 'Rice', sku: 'RICE', barcode: '' },
    unitOfMeasurement: { id: 2, name: 'Bag', symbol: 'bag' },
    available: 10,
  },
  quantity: 2,
  comment: '  Torn bags  ',
} satisfies LossEntryFormValues;

describe('normalizeLossEntry', () => {
  it('retains persisted values without UI identity, stock snapshot, or option metadata', () => {
    expect(normalizeLossEntry(entry)).toEqual({
      productVariantId: 1,
      unitOfMeasurementId: 2,
      quantity: 2,
      comment: 'Torn bags',
    });
    expect(
      normalizeLossEntry({
        ...entry,
        clientId: 'existing-9',
        stockItem: {
          productVariant: {
            id: 1,
            name: 'Renamed rice',
            sku: 'NEW-RICE',
            barcode: '123',
          },
          unitOfMeasurement: { id: 2, name: 'Renamed bag', symbol: 'bg' },
        },
      })
    ).toEqual(normalizeLossEntry(entry));
  });

  it('retains a missing stock line and unfinished fields', () => {
    expect(
      normalizeLossEntry({
        ...entry,
        stockItem: null,
        quantity: undefined,
        comment: '\t\n',
      })
    ).toEqual({
      productVariantId: null,
      unitOfMeasurementId: null,
      quantity: null,
      comment: '',
    });
  });
});
