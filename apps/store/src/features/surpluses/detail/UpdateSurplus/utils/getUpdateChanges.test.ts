import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { getSurplusFormDefaults } from '../../../shared/SurplusEditorForm';
import { getSurplusUpdateChanges } from './getUpdateChanges';

const initialSurplus: SurplusDetails = {
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-28T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-28T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouseTransfer: null,
  type: 'MANUAL',
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  status: SURPLUS_STATUS.DRAFT,
  surplusNumber: 'SUR-001',
  comment: 'Found during stocktake',

  totalPrice: 560,
  version: 2,
  surplusEntries: [
    {
      id: 17,
      productVariant: {
        barcode: '',
        id: 11,
        name: 'Jasmine Rice 5kg',
        sku: 'RICE-5KG',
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

describe('getSurplusUpdateChanges', () => {
  it('ignores product name and SKU changes for an unchanged ID', () => {
    const value = getSurplusFormDefaults(initialSurplus);
    value.surplusEntries[0].productVariant = {
      id: 11,
      name: 'Renamed rice',
      sku: 'NEW-SKU',
    };
    expect(
      getSurplusUpdateChanges({
        surplus: initialSurplus,
        formValue: value,
        status: SURPLUS_STATUS.DRAFT,
      })
    ).toBeUndefined();
  });

  it('serializes a replaced product as an ID in the full entry list', () => {
    const value = getSurplusFormDefaults(initialSurplus);
    value.surplusEntries[0].productVariant = {
      id: 12,
      name: 'Other rice',
      sku: '',
    };
    expect(
      getSurplusUpdateChanges({
        surplus: initialSurplus,
        formValue: value,
        status: SURPLUS_STATUS.DRAFT,
      })
    ).toEqual({
      surplusEntries: [
        {
          productVariantId: 12,
          unitOfMeasurementId: 2,
          quantity: 20,
          unitCost: 28,
          comment: 'New batch',
        },
      ],
    });
  });

  it('ignores unit name, symbol, and status changes for an unchanged ID', () => {
    const value = getSurplusFormDefaults(initialSurplus);
    value.surplusEntries[0].unitOfMeasurement = {
      id: 2,
      name: 'Renamed unit',
      symbol: 'NEW',
      status: 'DRAFT',
    };
    expect(
      getSurplusUpdateChanges({
        surplus: initialSurplus,
        formValue: value,
        status: SURPLUS_STATUS.DRAFT,
      })
    ).toBeUndefined();
  });

  it('serializes a replaced unit as an ID in the full entry list', () => {
    const value = getSurplusFormDefaults(initialSurplus);
    value.surplusEntries[0].unitOfMeasurement = {
      id: 3,
      name: 'Piece',
      symbol: null,
      status: 'ACTIVE',
    };
    expect(
      getSurplusUpdateChanges({
        surplus: initialSurplus,
        formValue: value,
        status: SURPLUS_STATUS.DRAFT,
      })
    ).toEqual({
      surplusEntries: [
        {
          productVariantId: 11,
          unitOfMeasurementId: 3,
          quantity: 20,
          unitCost: 28,
          comment: 'New batch',
        },
      ],
    });
  });

  it('ignores warehouse display changes when the ID is unchanged', () => {
    const value = getSurplusFormDefaults(initialSurplus);
    value.warehouse = { id: 4, name: 'Renamed warehouse', status: 'DRAFT' };
    expect(
      getSurplusUpdateChanges({
        surplus: initialSurplus,
        formValue: value,
        status: SURPLUS_STATUS.DRAFT,
      })
    ).toBeUndefined();
  });

  it('submits only the warehouse ID when the selection changes', () => {
    const value = getSurplusFormDefaults(initialSurplus);
    value.warehouse = { id: 8, name: 'Another warehouse', status: 'ACTIVE' };
    expect(
      getSurplusUpdateChanges({
        surplus: initialSurplus,
        formValue: value,
        status: SURPLUS_STATUS.DRAFT,
      })
    ).toEqual({ warehouseId: 8 });
  });

  it.each([
    SURPLUS_STATUS.DRAFT,
    SURPLUS_STATUS.COMPLETED,
  ])('does not replace unchanged entries for a negative zero price when saving %s', (status) => {
    const surplus = {
      ...initialSurplus,
      surplusEntries: initialSurplus.surplusEntries.map((entry) => ({
        ...entry,
        unitCost: 0,
      })),
    };
    const value = getSurplusFormDefaults(surplus);
    value.surplusEntries[0].unitCost = -0;

    expect(
      getSurplusUpdateChanges({ surplus, formValue: value, status })
    ).toEqual(status === SURPLUS_STATUS.DRAFT ? undefined : { status });
  });

  it('returns no PATCH for unchanged normalized values', () => {
    const value = getSurplusFormDefaults(initialSurplus);
    value.surplusNumber = ' SUR-001 ';
    value.comment = ' Found during stocktake ';
    value.surplusEntries = value.surplusEntries.map((entry, index) =>
      index === 0
        ? {
            ...entry,
            quantity: 20,
            unitCost: 28,
            comment: ' New batch ',
          }
        : entry
    );

    expect(
      getSurplusUpdateChanges({
        formValue: value,
        surplus: initialSurplus,
        status: SURPLUS_STATUS.DRAFT,
      })
    ).toBeUndefined();
  });

  it('sends only changed metadata and null for cleared optional fields', () => {
    const value = getSurplusFormDefaults(initialSurplus);
    value.warehouse = { id: 5, name: 'Another warehouse', status: 'ACTIVE' };
    value.comment = '   ';

    expect(
      getSurplusUpdateChanges({
        formValue: value,
        surplus: initialSurplus,
        status: SURPLUS_STATUS.DRAFT,
      })
    ).toEqual({
      warehouseId: 5,
      comment: null,
    });
  });

  it('replaces entries to clear an entry comment explicitly', () => {
    const value = getSurplusFormDefaults(initialSurplus);
    value.surplusEntries = value.surplusEntries.map((entry, index) =>
      index === 0 ? { ...entry, comment: '   ' } : entry
    );

    expect(
      getSurplusUpdateChanges({
        formValue: value,
        surplus: initialSurplus,
        status: SURPLUS_STATUS.DRAFT,
      })
    ).toEqual({
      surplusEntries: [
        {
          productVariantId: 11,
          unitOfMeasurementId: 2,
          quantity: 20,
          unitCost: 28,
          comment: null,
        },
      ],
    });
  });

  it('sends an empty entry list after deleting the final product', () => {
    const value = getSurplusFormDefaults(initialSurplus);
    value.surplusEntries = getSurplusFormDefaults().surplusEntries;

    expect(
      getSurplusUpdateChanges({
        formValue: value,
        surplus: initialSurplus,
        status: SURPLUS_STATUS.DRAFT,
      })
    ).toEqual({
      surplusEntries: [],
    });
  });

  it('returns the full entry list in the new order when products are reordered', () => {
    const surplus = {
      ...initialSurplus,
      surplusEntries: [
        ...initialSurplus.surplusEntries,
        {
          ...initialSurplus.surplusEntries[0],
          id: 18,
          productVariant: {
            sku: '',
            barcode: '',
            id: 12,
            name: 'Brown rice',
          },
        },
      ],
    };
    const value = getSurplusFormDefaults(surplus);
    value.surplusEntries = [value.surplusEntries[1], value.surplusEntries[0]];

    expect(
      getSurplusUpdateChanges({
        surplus,
        formValue: value,
        status: SURPLUS_STATUS.DRAFT,
      })
    ).toEqual({
      surplusEntries: [
        {
          productVariantId: 12,
          unitOfMeasurementId: 2,
          quantity: 20,
          unitCost: 28,
          comment: 'New batch',
        },
        {
          productVariantId: 11,
          unitOfMeasurementId: 2,
          quantity: 20,
          unitCost: 28,
          comment: 'New batch',
        },
      ],
    });
  });

  it('returns only the status when finalizing an unchanged draft', () => {
    const value = getSurplusFormDefaults(initialSurplus);

    expect(
      getSurplusUpdateChanges({
        formValue: value,
        surplus: initialSurplus,
        status: SURPLUS_STATUS.COMPLETED,
      })
    ).toEqual({
      status: SURPLUS_STATUS.COMPLETED,
    });
  });
});
