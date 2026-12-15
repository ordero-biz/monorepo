import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import {
  getLossFormDefaults,
  type LossFormValues,
} from '../../../shared/LossEditorForm';
import { getCreateLossData } from './getCreateData';

const value: LossFormValues = {
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  lossNumber: ' LOS-001 ',
  comment: ' Flooded shelf ',
  lossEntries: [
    {
      clientId: 'rice',
      stockItem: {
        productVariant: {
          id: 11,
          name: 'Jasmine Rice 5kg',
          sku: 'RICE-5KG',
          barcode: '',
        },
        unitOfMeasurement: { id: 2, name: 'Bag', symbol: 'bag' },
        available: 120,
      },
      quantity: 3,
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
        unitOfMeasurement: { id: 3, name: 'Bottle', symbol: null },
        available: 10,
      },
      quantity: 1,
      comment: '',
    },
    ...getLossFormDefaults().lossEntries,
  ],
};

describe('getCreateLossData', () => {
  it('trims text, drops blank rows, and omits empty comments', () => {
    expect(getCreateLossData(value, LOSS_STATUS.COMPLETED)).toEqual({
      warehouseId: 4,
      lossNumber: 'LOS-001',
      status: LOSS_STATUS.COMPLETED,
      comment: 'Flooded shelf',
      lossEntries: [
        {
          productVariantId: 11,
          unitOfMeasurementId: 2,
          quantity: 3,
          comment: 'Torn bags',
        },
        { productVariantId: 12, unitOfMeasurementId: 3, quantity: 1 },
      ],
    });
  });

  it('omits the loss comment when it is blank', () => {
    expect(
      getCreateLossData({ ...value, comment: '  ' }, LOSS_STATUS.DRAFT)
    ).not.toHaveProperty('comment');
  });
});
