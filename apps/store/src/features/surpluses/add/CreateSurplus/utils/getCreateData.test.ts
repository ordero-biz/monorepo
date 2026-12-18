import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { getSurplusFormDefaults } from '../../../shared/SurplusEditorForm';
import { getCreateSurplusData } from './getCreateData';

const initialSurplus: SurplusDetails = {
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-28T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-28T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  warehouseTransfer: null,
  type: 'MANUAL',
  status: SURPLUS_STATUS.DRAFT,
  surplusNumber: 'SUR-001',
  comment: 'Found during count',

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
      comment: 'Back shelf',
    },
  ],
};

describe('getCreateSurplusData', () => {
  it('omits blank optional metadata and the empty entry row on create', () => {
    const value = getSurplusFormDefaults();
    value.warehouse = { id: 4, name: 'Main Warehouse', status: 'ACTIVE' };
    value.surplusNumber = ' SUR-001 ';
    value.comment = '   ';

    expect(getCreateSurplusData(value, SURPLUS_STATUS.DRAFT)).toEqual({
      warehouseId: 4,
      surplusNumber: 'SUR-001',
      status: SURPLUS_STATUS.DRAFT,
      surplusEntries: [],
    });
  });

  it('keeps filled optional metadata and nested entries on create', () => {
    const value = getSurplusFormDefaults(initialSurplus);
    value.comment = ' Found during count ';

    expect(getCreateSurplusData(value, SURPLUS_STATUS.COMPLETED)).toEqual({
      warehouseId: 4,
      surplusNumber: 'SUR-001',
      comment: 'Found during count',
      status: SURPLUS_STATUS.COMPLETED,
      surplusEntries: [
        {
          productVariantId: 11,
          unitOfMeasurementId: 2,
          quantity: 20,
          unitCost: 28,
          comment: 'Back shelf',
        },
      ],
    });
  });

  it('omits a blank nested comment when creating an entry', () => {
    const value = getSurplusFormDefaults(initialSurplus);
    value.surplusEntries = value.surplusEntries.map((entry, index) =>
      index === 0 ? { ...entry, comment: '   ' } : entry
    );

    expect(
      getCreateSurplusData(value, SURPLUS_STATUS.DRAFT).surplusEntries
    ).toEqual([
      {
        productVariantId: 11,
        unitOfMeasurementId: 2,
        quantity: 20,
        unitCost: 28,
      },
    ]);
  });
});
