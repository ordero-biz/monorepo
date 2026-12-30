import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import {
  getReceivedTransferEntries,
  getReceiveTransferEntries,
  hasReceivedDifference,
} from './getReceiveData';

const unitOfMeasurement = {
  id: 4,
  name: 'Bag',
  symbol: 'bag',
  status: 'ACTIVE',
  comment: null,
} as const;

const transfer: TransferDetails = {
  id: 5,
  sourceWarehouse: { id: 1, name: 'Main Warehouse', status: 'ACTIVE' },
  destinationWarehouse: { id: 2, name: 'East Warehouse', status: 'ACTIVE' },
  transferNumber: 'Weekend restock',
  status: TRANSFER_STATUS.IN_TRANSIT,
  comment: null,
  dispatchedAt: '2026-10-30T09:00:00Z',
  dispatchedBy: 'owner@example.test',
  rejectedAt: null,
  rejectedBy: null,
  rejectionReason: null,
  rejectionComment: null,
  totalPrice: null,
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
      receivedQuantity: null,
      comment: null,
    },
    {
      id: 18,
      productVariant: { id: 12, name: 'Beans', sku: 'GR-2', barcode: '' },
      unitOfMeasurement,
      quantity: 5,
      availableQuantity: null,
      receivedQuantity: null,
      comment: null,
    },
  ],
  version: 2,
};

describe('getReceiveTransferEntries', () => {
  it('pairs each transfer entry with its sent and received quantities', () => {
    expect(
      getReceiveTransferEntries(transfer, {
        entries: [
          { clientId: '17', receivedQuantity: 1200 },
          { clientId: '18', receivedQuantity: 4 },
        ],
      })
    ).toEqual([
      { transferEntryId: 17, sentQuantity: 1200, receivedQuantity: 1200 },
      { transferEntryId: 18, sentQuantity: 5, receivedQuantity: 4 },
    ]);
  });

  it('matches by entry id and defaults missing entries to zero', () => {
    expect(
      getReceiveTransferEntries(transfer, {
        entries: [{ clientId: '18', receivedQuantity: 5 }],
      })
    ).toEqual([
      { transferEntryId: 17, sentQuantity: 1200, receivedQuantity: 0 },
      { transferEntryId: 18, sentQuantity: 5, receivedQuantity: 5 },
    ]);
  });

  it('adds surplus unit costs for matching entries and ignores unknown entry ids', () => {
    expect(
      getReceiveTransferEntries(
        transfer,
        {
          entries: [
            { clientId: '18', receivedQuantity: 6 },
            { clientId: '99', receivedQuantity: 1 },
            { clientId: '17', receivedQuantity: 1200 },
          ],
        },
        [{ entryId: 18, surplusUnitCost: 2.5 }]
      )
    ).toEqual([
      { transferEntryId: 17, sentQuantity: 1200, receivedQuantity: 1200 },
      {
        transferEntryId: 18,
        sentQuantity: 5,
        receivedQuantity: 6,
        surplusUnitCost: 2.5,
      },
    ]);
  });
});

describe('getReceivedTransferEntries', () => {
  it('skips unknown entries and entries without a received quantity', () => {
    expect(
      getReceivedTransferEntries(transfer.transferEntries, [
        { clientId: '17', receivedQuantity: undefined },
        { clientId: '99', receivedQuantity: 3 },
        { clientId: '18', receivedQuantity: 0 },
      ])
    ).toEqual([{ entry: transfer.transferEntries[1], receivedQuantity: 0 }]);
  });
});
describe('hasReceivedDifference', () => {
  it('is false when every received quantity matches the sent quantity', () => {
    expect(
      hasReceivedDifference([
        { transferEntryId: 17, sentQuantity: 1200, receivedQuantity: 1200 },
        { transferEntryId: 18, sentQuantity: 5, receivedQuantity: 5 },
      ])
    ).toBe(false);
  });

  it('ignores floating point noise below the supported precision', () => {
    expect(
      hasReceivedDifference([
        { transferEntryId: 17, sentQuantity: 0.3, receivedQuantity: 0.1 + 0.2 },
      ])
    ).toBe(false);
  });

  it('is true when any entry has a shortage or surplus', () => {
    expect(
      hasReceivedDifference([
        { transferEntryId: 17, sentQuantity: 1200, receivedQuantity: 1200 },
        { transferEntryId: 18, sentQuantity: 5, receivedQuantity: 6 },
      ])
    ).toBe(true);
  });
});
