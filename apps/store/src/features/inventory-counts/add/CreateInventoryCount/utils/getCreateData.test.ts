import { INVENTORY_COUNT_STATUS } from '@/lib/domain/inventory-counts/constants';
import {
  getInventoryCountFormDefaults,
  type InventoryCountFormValues,
} from '../../../shared/InventoryCountEditorForm';
import { getCreateInventoryCountData } from './getCreateData';

const unitOfMeasurement = { id: 2, name: 'Bag', symbol: 'bag' };

const value: InventoryCountFormValues = {
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  inventoryCountNumber: ' INV-001 ',
  comment: ' Zone A ',
  inventoryCountEntries: [
    {
      clientId: 'rice',
      stockItem: {
        productVariant: {
          id: 11,
          name: 'Jasmine Rice 5kg',
          sku: 'RICE-5KG',
          barcode: '',
        },
        unitOfMeasurement,
        available: 120,
      },
      actualQuantity: 118,
      comment: ' Torn bags ',
    },
    {
      clientId: 'oil',
      stockItem: {
        productVariant: {
          id: 12,
          name: 'Sunflower Oil 1L',
          sku: 'OIL-1L',
          barcode: '',
        },
        unitOfMeasurement,
        available: 10,
      },
      actualQuantity: 0,
      comment: '',
    },
    ...getInventoryCountFormDefaults().inventoryCountEntries,
  ],
};

describe('getCreateInventoryCountData', () => {
  it('trims text, drops blank rows, and omits empty comments', () => {
    expect(getCreateInventoryCountData(value)).toEqual({
      warehouseId: 4,
      inventoryCountNumber: 'INV-001',
      status: INVENTORY_COUNT_STATUS.DRAFT,
      comment: 'Zone A',
      inventoryCountEntries: [
        { productVariantId: 11, actualQuantity: 118, comment: 'Torn bags' },
        { productVariantId: 12, actualQuantity: 0 },
      ],
    });
  });

  it('omits the count comment when it is blank', () => {
    expect(
      getCreateInventoryCountData({ ...value, comment: '  ' })
    ).not.toHaveProperty('comment');
  });
});
