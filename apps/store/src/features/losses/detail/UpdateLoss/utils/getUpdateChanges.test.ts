import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { getLossFormDefaults } from '../../../shared/LossEditorForm';
import { getLossUpdateChanges } from './getUpdateChanges';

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
  comment: null,

  totalPrice: 0,
  version: 2,
  lossEntries: [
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
        symbol: 'bag',
        status: 'ACTIVE',
      },
      quantity: 20,
      totalPrice: 0,
      comment: null,
    },
  ],
};

describe('getLossUpdateChanges', () => {
  it('returns nothing when an unchanged draft is saved as a draft', () => {
    expect(
      getLossUpdateChanges({
        loss,
        formValue: getLossFormDefaults(loss),
        status: LOSS_STATUS.DRAFT,
      })
    ).toBeUndefined();
  });

  it('sends only changed fields and replaces the entries list when it changes', () => {
    const formValue = getLossFormDefaults(loss);

    expect(
      getLossUpdateChanges({
        loss,
        formValue: {
          ...formValue,
          comment: ' Water damage ',
          lossEntries: [{ ...formValue.lossEntries[0], quantity: 5 }],
        },
        status: LOSS_STATUS.DRAFT,
      })
    ).toEqual({
      comment: 'Water damage',
      lossEntries: [
        {
          productVariantId: 11,
          unitOfMeasurementId: 2,
          quantity: 5,
          comment: null,
        },
      ],
    });
  });

  it('sends the completion status even without other changes', () => {
    expect(
      getLossUpdateChanges({
        loss,
        formValue: getLossFormDefaults(loss),
        status: LOSS_STATUS.COMPLETED,
      })
    ).toEqual({ status: LOSS_STATUS.COMPLETED });
  });
});
