import type { SurplusEntryFormValues } from '../../../shared/SurplusEditorForm/types';
import { normalizeSurplusEntry } from './normalizeSurplusEntry';

const entry = {
  clientId: 'local-1',
  productVariant: { id: 1, name: 'Rice', sku: 'RICE' },
  unitOfMeasurement: { id: 2, name: 'Bag', symbol: 'bag', status: 'ACTIVE' },
  quantity: 2,
  unitCost: 5,
  comment: '  Deliver before noon  ',
} satisfies SurplusEntryFormValues;

describe('normalizeSurplusEntry', () => {
  it('retains persisted values without UI identity or option metadata', () => {
    expect(normalizeSurplusEntry(entry)).toEqual({
      productVariantId: 1,
      unitOfMeasurementId: 2,
      quantity: 2,
      unitCost: 5,
      comment: 'Deliver before noon',
    });
    expect(
      normalizeSurplusEntry({
        ...entry,
        clientId: 'saved-9',
        productVariant: { id: 1, name: 'Renamed rice', sku: 'NEW-RICE' },
        unitOfMeasurement: {
          id: 2,
          name: 'Renamed bag',
          symbol: 'bg',
          status: 'DRAFT',
        },
      })
    ).toEqual(normalizeSurplusEntry(entry));
  });

  it('retains missing selections and unfinished fields', () => {
    expect(
      normalizeSurplusEntry({
        ...entry,
        productVariant: null,
        unitOfMeasurement: null,
        quantity: undefined,
        unitCost: undefined,
        comment: '\t\n',
      })
    ).toEqual({
      productVariantId: null,
      unitOfMeasurementId: null,
      quantity: undefined,
      unitCost: undefined,
      comment: '',
    });
  });

  it.each([
    undefined,
    0,
    2,
    5.25,
    -3.5,
  ])('preserves numeric quantity and price %j including unfinished fields', (value) => {
    expect(
      normalizeSurplusEntry({ ...entry, quantity: value, unitCost: value })
    ).toMatchObject({ quantity: value, unitCost: value });
  });

  it('preserves meaningful whitespace inside comments', () => {
    expect(
      normalizeSurplusEntry({
        ...entry,
        comment: '  First line\nSecond  line\t ',
      }).comment
    ).toBe('First line\nSecond  line');
  });

  it('does not modify the original form values', () => {
    const original = structuredClone(entry);
    normalizeSurplusEntry(original);
    expect(original).toEqual(entry);
  });
});
