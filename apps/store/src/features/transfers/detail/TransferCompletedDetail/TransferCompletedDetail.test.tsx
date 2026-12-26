import { screen, within } from '@testing-library/react';
import { getWarehouseDetailRoute } from '@/lib/client/routes';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { TransferCompletedDetail } from './TransferCompletedDetail';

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
  status: TRANSFER_STATUS.COMPLETED,
  comment: null,
  dispatchedAt: '2026-10-30T09:00:00Z',
  dispatchedBy: 'sender@example.test',
  rejectedAt: null,
  rejectedBy: null,
  rejectionReason: null,
  rejectionComment: null,
  totalPrice: 1423.6,
  completedAt: '2026-11-04T14:30:00Z',
  completedBy: 'receiver@example.test',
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
      receivedQuantity: 1200,
      comment: 'Keep dry',
    },
    {
      id: 18,
      productVariant: {
        id: 12,
        name: 'Ground Coffee 250g',
        sku: 'BV-0612',
        barcode: '',
      },
      unitOfMeasurement: {
        id: 5,
        name: 'Box',
        symbol: null,
        status: 'ACTIVE',
        comment: null,
      },
      quantity: 18,
      availableQuantity: null,
      receivedQuantity: 17,
      comment: null,
    },
    {
      id: 19,
      productVariant: {
        id: 13,
        name: 'Penne Pasta 500g',
        sku: 'GR-3110',
        barcode: '',
      },
      unitOfMeasurement: {
        id: 5,
        name: 'Box',
        symbol: null,
        status: 'ACTIVE',
        comment: null,
      },
      quantity: 60,
      availableQuantity: null,
      receivedQuantity: 62,
      comment: null,
    },
  ],
  version: 4,
};

const { setup } = prepareStoreSetup({
  component: TransferCompletedDetail,
  props: { transfer },
});

describe('TransferCompletedDetail', () => {
  it('displays the received route and the receive log next to the dispatch log', () => {
    setup();

    expect(
      screen.getByRole('heading', { name: 'Transfer route & details' })
    ).toBeVisible();
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      [
        'Transfer value · at cost',
        'From warehouse',
        'To warehouse',
        'Created',
        'Dispatched',
        'Received',
        'Comment',
      ]
    );
    expect(
      screen.getAllByRole('definition').map((item) => item.textContent)
    ).toEqual([
      '$1,423.60',
      'Main Warehouse',
      'East Warehouse',
      'Oct 29, 2026, 10:00 AM · owner@example.test',
      'Oct 30, 2026, 9:00 AM · sender@example.test',
      'Nov 4, 2026, 2:30 PM · receiver@example.test',
      '-',
    ]);
    expect(
      screen.getByRole('link', { name: 'East Warehouse' })
    ).toHaveAttribute('href', getWarehouseDetailRoute(2));
    expect(screen.getByText('3 SKUs')).toBeVisible();
    expect(screen.queryByText('Awaiting receipt')).not.toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('displays a returned transfer with the route back and the rejection log', () => {
    setup({
      transfer: {
        ...transfer,
        status: TRANSFER_STATUS.RETURNED,
        rejectedAt: '2026-11-01T10:05:00Z',
        rejectedBy: 'receiver@example.test',
        rejectionReason: 'Damaged products',
        rejectionComment: 'Boxes are wet',
        completedBy: 'sender@example.test',
      },
    });

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      [
        'Transfer value · at cost',
        'From warehouse',
        'To warehouse',
        'Created',
        'Dispatched',
        'Rejected',
        'Returned',
        'Comment',
        'Rejection reason',
        'Rejection comment',
      ]
    );
    expect(
      screen
        .getAllByRole('definition')
        .slice(-5)
        .map((item) => item.textContent)
    ).toEqual([
      'Nov 1, 2026, 10:05 AM · receiver@example.test',
      'Nov 4, 2026, 2:30 PM · sender@example.test',
      '-',
      'Damaged products',
      'Boxes are wet',
    ]);
    expect(screen.queryByText('Awaiting return')).not.toBeInTheDocument();
  });

  it('formats the transfer value and receipt timestamp using the Store locale', () => {
    const { setup } = prepareStoreSetup({
      component: TransferCompletedDetail,
      props: { transfer },
      locale: 'uk-UA',
    });
    setup();

    expect(
      screen.getByText('4 лист. 2026 р., 14:30 · receiver@example.test')
    ).toBeVisible();
    expect(screen.getByText(/^1\s423,60\sUSD$/)).toBeVisible();
  });

  it('displays sent and received quantities with their difference without editing controls', () => {
    setup();

    const table = screen.getByRole('table', { name: 'Transfer entries' });
    expect(within(table).getAllByRole('row')).toHaveLength(4);

    const sugar = within(table).getByRole('row', { name: /Cane Sugar 1kg/ });
    expect(
      within(sugar)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual([
      'CSCane Sugar 1kgGR-0904',
      '4829000000608',
      'Pack (pk)',
      '1,200',
      '1,200',
      '0',
      'Keep dry',
    ]);
    const coffee = within(table).getByRole('row', {
      name: /Ground Coffee 250g/,
    });
    expect(
      within(coffee)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual([
      'GCGround Coffee 250gBV-0612',
      '-',
      'Box',
      '18',
      '17',
      '-1',
      '-',
    ]);
    const pasta = within(table).getByRole('row', { name: /Penne Pasta 500g/ });
    expect(within(pasta).getByText('+2')).toBeVisible();

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Receive|Reject|Match sent/ })
    ).not.toBeInTheDocument();
  });

  it('shows a dash when a received quantity is missing', () => {
    setup({
      transfer: {
        ...transfer,
        transferEntries: [
          { ...transfer.transferEntries[0], receivedQuantity: null },
        ],
      },
    });

    const row = within(
      screen.getByRole('table', { name: 'Transfer entries' })
    ).getByRole('row', { name: /Cane Sugar 1kg/ });
    const cells = within(row).getAllByRole('cell');
    expect(cells[4]).toHaveTextContent(/^-$/);
    expect(cells[5]).toHaveTextContent(/^-$/);
  });

  it('counts the same SKU in two units once while displaying both entries', () => {
    const sugar = transfer.transferEntries[0];
    const coffee = transfer.transferEntries[1];
    setup({
      transfer: {
        ...transfer,
        transferEntries: [
          sugar,
          { ...coffee, productVariant: sugar.productVariant },
        ],
      },
    });

    expect(screen.getByText('1 SKU')).toBeVisible();
    const table = screen.getByRole('table', { name: 'Transfer entries' });
    expect(
      within(table).getByRole('cell', { name: 'Pack (pk)' })
    ).toBeVisible();
    expect(within(table).getByRole('cell', { name: 'Box' })).toBeVisible();
  });

  it('displays an empty entries table without adding a placeholder row', () => {
    setup({ transfer: { ...transfer, transferEntries: [] } });

    expect(screen.getByText('No products in this transfer.')).toBeVisible();
    expect(screen.getByText('0 SKUs')).toBeVisible();
  });
});
