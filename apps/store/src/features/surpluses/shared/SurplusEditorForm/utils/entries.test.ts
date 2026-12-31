import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import type { SurplusEntryFormValues, SurplusFormValues } from '../types';
import {
  createEmptySurplusEntry,
  getSurplusEntriesPayload,
  getSurplusEntryAmount,
  getSurplusFormDefaults,
  getSurplusTotal,
} from './entries';

const completeEntry: SurplusEntryFormValues = {
  ...createEmptySurplusEntry('new-1'),
  productVariant: {
    id: 11,
    name: 'Jasmine Rice 5kg',
    sku: 'RICE-5KG',
    unitOfMeasurement: { id: 2, name: 'Bag', symbol: 'bag', status: 'ACTIVE' },
  },
  quantity: 20,
  unitCost: 28,
  comment: ' New batch ',
};

const validForm = (): SurplusFormValues => ({
  ...getSurplusFormDefaults(),
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  surplusNumber: 'SUR-001',
});

describe('surplus form utilities', () => {
  it('previews incomplete rows but counts only complete entries in the total', () => {
    const partial = { ...completeEntry, productVariant: null };
    const free = { ...completeEntry, unitCost: 0 };
    expect(getSurplusEntryAmount(partial)).toBe(560);
    expect(
      getSurplusEntryAmount({ ...completeEntry, quantity: undefined })
    ).toBe(0);
    expect(getSurplusEntryAmount(free)).toBe(0);
    expect(
      getSurplusTotal({ surplusEntries: [partial, completeEntry, free] })
    ).toEqual({
      count: 2,
      total: 560,
    });
  });

  it('starts with a single blank entry and maps existing entries to editable values', () => {
    expect(getSurplusFormDefaults().surplusEntries).toEqual([
      createEmptySurplusEntry('initial-placeholder'),
    ]);

    const initialSurplus: SurplusDetails = {
      completedAt: null,
      completedBy: null,
      createdAt: '2026-10-28T10:00:00Z',
      createdBy: 'owner@example.test',
      updatedAt: '2026-10-28T10:00:00Z',
      updatedBy: 'owner@example.test',
      id: 8,
      warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
      warehouseTransfer: null,
      type: 'MANUAL',
      status: 'DRAFT',
      surplusNumber: 'SUR-001',
      comment: 'Delivery',
      totalPrice: 560,
      version: 1,
      surplusEntries: [
        {
          id: 17,
          productVariant: {
            id: 11,
            name: 'Jasmine Rice 5kg',
            sku: 'RICE-5KG',
            barcode: '',
          },
          unitOfMeasurement: {
            id: 2,
            name: 'Bag',
            status: 'ACTIVE',
            symbol: 'bag',
          },
          quantity: 20,
          unitCost: 28,
          comment: 'New batch',
        },
      ],
    };

    const defaults = getSurplusFormDefaults(initialSurplus);
    expect(getSurplusFormDefaults().warehouse).toBeNull();
    expect(defaults.warehouse).toEqual(initialSurplus.warehouse);
    expect(defaults.warehouse).not.toBe(initialSurplus.warehouse);

    expect(defaults).toMatchObject({
      warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
      surplusNumber: 'SUR-001',
      comment: 'Delivery',
    });
    expect(defaults.surplusEntries[0]).toMatchObject({
      clientId: 'existing-17',
      productVariant: {
        id: 11,
        name: 'Jasmine Rice 5kg',
        sku: 'RICE-5KG',
        unitOfMeasurement: {
          id: 2,
          name: 'Bag',
          symbol: 'bag',
          status: 'ACTIVE',
        },
      },
      quantity: 20,
      unitCost: 28,
    });
    expect(defaults.surplusEntries[0].productVariant).not.toBe(
      initialSurplus.surplusEntries[0].productVariant
    );
    expect(
      defaults.surplusEntries[0].productVariant?.unitOfMeasurement
    ).not.toBe(initialSurplus.surplusEntries[0].unitOfMeasurement);
    expect(defaults.surplusEntries).toHaveLength(1);
    expect(
      getSurplusFormDefaults({ ...initialSurplus, surplusEntries: [] })
        .surplusEntries
    ).toEqual([createEmptySurplusEntry('initial-placeholder')]);
  });

  it('omits the blank placeholder from payload', () => {
    const value = validForm();
    value.surplusEntries.unshift(completeEntry);

    expect(getSurplusEntriesPayload(value)).toEqual([
      {
        productVariantId: 11,
        quantity: 20,
        unitCost: 28,
        comment: 'New batch',
      },
    ]);
  });

  it('explicitly clears an empty entry comment', () => {
    const value = validForm();
    value.surplusEntries.unshift({
      ...completeEntry,
      comment: ' ',
    });

    expect(getSurplusEntriesPayload(value)[0]?.comment).toBeNull();
  });
});
