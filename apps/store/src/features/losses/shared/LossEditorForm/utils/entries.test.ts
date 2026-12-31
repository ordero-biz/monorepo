import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { getStockItemKey } from '@/lib/domain/warehouses/stockSelection';
import type { LossFormValues } from '../types';
import {
  createEmptyLossEntry,
  getLossEntriesCount,
  getLossEntriesPayload,
  getLossFormDefaults,
  getUnitOfMeasurementLabel,
  hasOnlyBlankLossEntry,
  isBlankLossEntry,
} from './entries';

const rice = {
  productVariant: {
    id: 11,
    name: 'Jasmine Rice 5kg',
    sku: 'RICE-5KG',
    barcode: '4820019200014',
  },
  unitOfMeasurement: { id: 2, name: 'Bag', symbol: 'bag' },
  available: 120,
};

const loss: LossDetails = {
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  status: LOSS_STATUS.DRAFT,
  lossNumber: 'LOS-009',
  warehouseTransfer: null,
  type: 'MANUAL',
  comment: 'Water damage',

  totalPrice: 0,
  version: 2,
  lossEntries: [
    {
      id: 17,
      productVariant: rice.productVariant,
      unitOfMeasurement: {
        id: 2,
        name: 'Bag',
        symbol: 'bag',
        status: 'ACTIVE',
      },
      quantity: 20,
      totalPrice: 0,
      comment: null,
    },
  ],
};

describe('loss entries', () => {
  it('starts a new loss with one blank placeholder row', () => {
    expect(getLossFormDefaults()).toEqual({
      warehouse: null,
      lossNumber: '',
      comment: '',
      lossEntries: [createEmptyLossEntry('initial-placeholder')],
    });
  });

  it('restores saved entries as stock lines without a known availability', () => {
    expect(getLossFormDefaults(loss)).toEqual({
      warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
      lossNumber: 'LOS-009',
      comment: 'Water damage',
      lossEntries: [
        {
          clientId: 'existing-17',
          stockItem: {
            productVariant: rice.productVariant,
            unitOfMeasurement: { id: 2, name: 'Bag', symbol: 'bag' },
          },
          quantity: 20,
          comment: '',
        },
      ],
    });
  });

  it('treats only rows without a product, quantity, or comment as blank', () => {
    expect(isBlankLossEntry(createEmptyLossEntry('a'))).toBe(true);
    expect(
      isBlankLossEntry({ ...createEmptyLossEntry('a'), comment: '  ' })
    ).toBe(true);
    expect(
      isBlankLossEntry({ ...createEmptyLossEntry('a'), quantity: 1 })
    ).toBe(false);
    expect(hasOnlyBlankLossEntry([createEmptyLossEntry('a')])).toBe(true);
    expect(
      hasOnlyBlankLossEntry([
        createEmptyLossEntry('a'),
        createEmptyLossEntry('b'),
      ])
    ).toBe(false);
  });

  it('builds the payload from non-blank rows and counts complete rows', () => {
    const value: LossFormValues = {
      warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
      lossNumber: 'LOS-009',
      comment: '',
      lossEntries: [
        {
          clientId: 'rice',
          stockItem: rice,
          quantity: 3,
          comment: ' Torn bags ',
        },
        createEmptyLossEntry('blank'),
      ],
    };

    expect(getLossEntriesPayload(value)).toEqual([
      {
        productVariantId: 11,
        unitOfMeasurementId: 2,
        quantity: 3,
        comment: 'Torn bags',
      },
    ]);
    expect(getLossEntriesCount(value)).toBe(1);
    expect(
      getLossEntriesCount({
        ...value,
        lossEntries: [
          ...value.lossEntries,
          {
            clientId: 'incomplete',
            stockItem: rice,
            quantity: undefined,
            comment: '',
          },
        ],
      })
    ).toBe(1);
  });

  it('labels stock lines by product, unit, and symbol', () => {
    expect(getStockItemKey(rice)).toBe('11:2');
    expect(getUnitOfMeasurementLabel(rice.unitOfMeasurement)).toBe('Bag (bag)');
    expect(
      getUnitOfMeasurementLabel({ id: 3, name: 'Box', symbol: null })
    ).toBe('Box');
  });
});
