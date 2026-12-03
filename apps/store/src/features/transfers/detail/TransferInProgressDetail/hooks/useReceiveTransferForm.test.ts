import { renderHook } from '@testing-library/react';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { useReceiveTransferForm } from './useReceiveTransferForm';

const unitOfMeasurement = {
  id: 4,
  name: 'Bag',
  symbol: 'bag',
  status: 'ACTIVE',
  comment: null,
} as const;

const transfer: TransferDetails = {
  id: 5,
  sourceWarehouse: {
    id: 1,
    name: 'Main Warehouse',
    status: WAREHOUSE_STATUS.ACTIVE,
  },
  destinationWarehouse: {
    id: 2,
    name: 'East Warehouse',
    status: WAREHOUSE_STATUS.ACTIVE,
  },
  transferNumber: 'Weekend restock',
  status: TRANSFER_STATUS.IN_TRANSIT,
  comment: null,
  dispatchedAt: '2026-10-30T09:00:00Z',
  dispatchedBy: 'owner@example.test',
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-29T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-30T09:00:00Z',
  updatedBy: 'owner@example.test',
  transferEntries: [
    {
      id: 17,
      productVariant: { id: 11, name: 'Rice', sku: 'GR-1', barcode: '' },
      unitOfMeasurement,
      quantity: 1200,
      availableQuantity: null,
      comment: null,
    },
    {
      id: 18,
      productVariant: { id: 12, name: 'Beans', sku: 'GR-2', barcode: '' },
      unitOfMeasurement,
      quantity: 5,
      availableQuantity: null,
      comment: null,
    },
  ],
  version: 2,
};

describe('useReceiveTransferForm', () => {
  it('starts every received quantity at the dispatched quantity', () => {
    const { result } = renderHook(() => useReceiveTransferForm(transfer));

    expect(result.current.state.values).toEqual({
      entries: [
        { entryId: 17, receivedQuantity: 1200 },
        { entryId: 18, receivedQuantity: 5 },
      ],
    });
  });

  it('starts with no entries for an empty transfer', () => {
    const { result } = renderHook(() =>
      useReceiveTransferForm({ ...transfer, transferEntries: [] })
    );

    expect(result.current.state.values).toEqual({ entries: [] });
  });
});
