import { screen, within } from '@testing-library/react';
import { getWarehouseDetailRoute } from '@/lib/client/routes';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { TransferRejectedDetail } from './TransferRejectedDetail';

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
  transferNumber: 'Coffee top-up',
  status: TRANSFER_STATUS.REJECTED,
  comment: null,
  dispatchedAt: '2026-10-30T09:00:00Z',
  dispatchedBy: 'sender@example.test',
  rejectedAt: '2026-11-04T14:30:00Z',
  rejectedBy: 'receiver@example.test',
  rejectionReason: 'Damaged',
  rejectionComment: 'Boxes are wet',
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-29T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-11-04T14:30:00Z',
  updatedBy: 'receiver@example.test',
  transferEntries: [
    {
      id: 17,
      productVariant: {
        id: 11,
        name: 'Cane Sugar 1kg',
        sku: 'GR-0904',
        barcode: '4829000000608',
      },
      unitOfMeasurement: {
        id: 4,
        name: 'Pack',
        symbol: 'pk',
        status: 'ACTIVE',
        comment: null,
      },
      quantity: 1200,
      availableQuantity: null,
      receivedQuantity: null,
      comment: 'Keep dry',
    },
  ],
  version: 4,
};

const { setup } = prepareStoreSetup({
  component: TransferRejectedDetail,
  props: { transfer },
});

describe('TransferRejectedDetail', () => {
  it('displays the rejected route with the rejection log, reason and comment', () => {
    setup();

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      [
        'From warehouse',
        'To warehouse',
        'Comment',
        'Created',
        'Dispatched',
        'Rejected',
        'Rejection reason',
        'Rejection comment',
      ]
    );
    expect(
      screen.getAllByRole('definition').map((item) => item.textContent)
    ).toEqual([
      'Main Warehouse',
      'East Warehouse',
      '-',
      'Oct 29, 2026, 10:00 AM · owner@example.test',
      'Oct 30, 2026, 9:00 AM · sender@example.test',
      'Nov 4, 2026, 2:30 PM · receiver@example.test',
      'Damaged',
      'Boxes are wet',
    ]);
    expect(
      screen.getByRole('link', { name: 'East Warehouse' })
    ).toHaveAttribute('href', getWarehouseDetailRoute(2));
    expect(screen.getByText('Awaiting return')).toBeVisible();
    expect(screen.queryByText('Awaiting receipt')).not.toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent(
      'Rejected. The products were not added to East Warehouse and are locked until received back at Main Warehouse.'
    );
  });

  it('shows dashes when the transfer was rejected without a reason or comment', () => {
    setup({
      transfer: { ...transfer, rejectionReason: null, rejectionComment: null },
    });

    expect(
      screen
        .getAllByRole('definition')
        .slice(-2)
        .map((item) => item.textContent)
    ).toEqual(['-', '-']);
  });

  it('displays sent quantities without received ones', () => {
    setup();

    const table = screen.getByRole('table', { name: 'Transfer entries' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual(['Product', 'Barcode', 'Unit', 'Sent', 'Comment']);
    expect(
      within(within(table).getByRole('row', { name: /Cane Sugar 1kg/ }))
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual([
      'CSCane Sugar 1kgGR-0904',
      '4829000000608',
      'Pack (pk)',
      '1,200',
      'Keep dry',
    ]);
  });
});
