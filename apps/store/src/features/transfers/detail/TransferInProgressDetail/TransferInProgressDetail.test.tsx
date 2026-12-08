import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getWarehouseDetailRoute } from '@/lib/client/routes';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { TransferInProgressDetail } from './TransferInProgressDetail';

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
  comment: 'Fragile items on top',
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
      productVariant: {
        id: 11,
        name: 'Jasmine Rice 5kg',
        sku: 'GR-1042',
        barcode: '4820019200014',
      },
      unitOfMeasurement: {
        id: 4,
        name: 'Bag',
        symbol: 'bag',
        status: 'ACTIVE',
        comment: null,
      },
      quantity: 1200,
      availableQuantity: null,
      comment: 'Keep dry',
    },
    {
      id: 18,
      productVariant: {
        id: 12,
        name: 'Rice sample',
        sku: 'GR-1043',
        barcode: '4820019200021',
      },
      unitOfMeasurement: {
        id: 5,
        name: 'Box',
        symbol: null,
        status: 'ACTIVE',
        comment: null,
      },
      quantity: 5,
      availableQuantity: null,
      comment: null,
    },
  ],
  version: 2,
};

const { setup } = prepareStoreSetup({
  component: TransferInProgressDetail,
  props: { transfer },
});

describe('TransferInProgressDetail', () => {
  it('displays the transfer route, audit details and every entry with received quantities', () => {
    setup();

    expect(screen.getByRole('note')).toHaveTextContent(
      'In transit. Stock has been deducted from Main Warehouse and is locked until received at East Warehouse. Only received quantities can be changed while in transit.'
    );
    expect(
      screen.getByRole('heading', { name: 'Transfer route & details' })
    ).toBeVisible();
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      ['From warehouse', 'To warehouse', 'Comment', 'Dispatched', 'Created']
    );
    expect(
      screen.getAllByRole('definition').map((item) => item.textContent)
    ).toEqual([
      'Main Warehouse',
      'East Warehouse',
      'Fragile items on top',
      '30 Oct 2026, 09:00 · owner@example.test',
      '29 Oct 2026, 10:00 · owner@example.test',
    ]);
    expect(
      screen.getByRole('link', { name: 'Main Warehouse' })
    ).toHaveAttribute('href', getWarehouseDetailRoute(1));
    expect(
      screen.getByRole('link', { name: 'East Warehouse' })
    ).toHaveAttribute('href', getWarehouseDetailRoute(2));
    expect(screen.getByText('2 SKUs')).toBeVisible();
    expect(screen.getByText('Awaiting receipt')).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Transfer entries' })
    ).toBeVisible();
    expect(screen.getByText('2')).toBeVisible();

    const table = screen.getByRole('table', { name: 'Transfer entries' });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    const rice = within(table).getByRole('row', { name: /Jasmine Rice 5kg/ });
    const productCell = within(
      within(rice).getByRole('cell', { name: /Jasmine Rice 5kg/ })
    );
    expect(productCell.getByText('Jasmine Rice 5kg')).toBeVisible();
    expect(productCell.getByText('GR-1042')).toBeVisible();
    expect(productCell.getByRole('button', { name: 'Copy SKU' })).toBeVisible();
    expect(within(rice).getByText('4820019200014')).toBeVisible();
    expect(
      within(rice).getByRole('button', { name: 'Copy barcode' })
    ).toBeVisible();
    expect(within(rice).getByText('Bag (bag)')).toBeVisible();
    expect(within(rice).getByText('1,200')).toBeVisible();
    expect(
      within(rice).getByRole('textbox', {
        name: 'Received quantity of Jasmine Rice 5kg',
      })
    ).toHaveValue('1,200');
    expect(
      within(rice).getByRole('button', {
        name: 'Match sent quantity for Jasmine Rice 5kg',
      })
    ).toBeDisabled();
    expect(within(rice).getByText('0')).toBeVisible();
    expect(within(rice).getByText('Keep dry')).toBeVisible();
    const sample = within(table).getByRole('row', { name: /Rice sample/ });
    expect(within(sample).getByText('GR-1043')).toBeVisible();
    expect(
      within(sample).getByRole('button', { name: 'Copy SKU' })
    ).toBeVisible();
    expect(within(sample).getByText('4820019200021')).toBeVisible();
    expect(
      within(sample).getByRole('button', { name: 'Copy barcode' })
    ).toBeVisible();
    expect(within(sample).getByText('Box')).toBeVisible();
    expect(
      within(sample).getByRole('textbox', {
        name: 'Received quantity of Rice sample',
      })
    ).toHaveValue('5');
    expect(within(sample).getByText('-')).toBeVisible();
    expect(
      within(table).queryByRole('row', { name: /Total/ })
    ).not.toBeInTheDocument();

    expect(screen.getAllByRole('textbox')).toHaveLength(2);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Save draft|Transfer|Reject/ })
    ).not.toBeInTheDocument();

    const actions = screen.getByRole('complementary', {
      name: 'Transfer receive actions',
    });
    expect(within(actions).getAllByRole('button')).toHaveLength(1);
    expect(
      within(actions).getByRole('button', { name: 'Receive' })
    ).toBeEnabled();
  });

  it('shows the difference for each entry as received quantities change', async () => {
    const user = userEvent.setup();
    setup();

    const table = screen.getByRole('table', { name: 'Transfer entries' });
    const rice = within(table).getByRole('row', { name: /Jasmine Rice 5kg/ });
    const sample = within(table).getByRole('row', { name: /Rice sample/ });

    const riceInput = within(rice).getByRole('textbox', {
      name: 'Received quantity of Jasmine Rice 5kg',
    });
    await user.clear(riceInput);
    expect(within(rice).getByText('-')).toBeVisible();
    await user.type(riceInput, '1205.5');
    expect(within(rice).getByText('+5.5')).toBeVisible();

    const sampleInput = within(sample).getByRole('textbox', {
      name: 'Received quantity of Rice sample',
    });
    const matchSampleButton = within(sample).getByRole('button', {
      name: 'Match sent quantity for Rice sample',
    });
    await user.clear(sampleInput);
    await user.type(sampleInput, '3');
    expect(within(sample).getByText('-2')).toBeVisible();
    expect(matchSampleButton).toBeEnabled();

    await user.click(matchSampleButton);
    expect(sampleInput).toHaveValue('5');
    expect(within(sample).getByText('0')).toBeVisible();
    expect(matchSampleButton).toBeDisabled();
  });

  it('requires a received quantity and clears the error once corrected', async () => {
    const user = userEvent.setup();
    setup();

    const table = screen.getByRole('table', { name: 'Transfer entries' });
    const sample = within(table).getByRole('row', { name: /Rice sample/ });
    const input = within(sample).getByRole('textbox', {
      name: 'Received quantity of Rice sample',
    });
    await user.clear(input);
    expect(
      screen.queryByText('Received quantity is required')
    ).not.toBeInTheDocument();

    await user.tab();
    expect(
      await screen.findByText('Received quantity is required')
    ).toBeVisible();

    await user.type(input, '0');
    expect(
      screen.queryByText('Received quantity is required')
    ).not.toBeInTheDocument();
    expect(within(sample).getByText('-5')).toBeVisible();
  });

  it('displays empty entries and nullable values', () => {
    setup({
      transfer: {
        ...transfer,
        comment: null,
        dispatchedAt: null,
        dispatchedBy: null,
        transferEntries: [],
      },
    });

    expect(screen.getByText('No products in this transfer.')).toBeVisible();
    expect(screen.getByText('0 SKUs')).toBeVisible();
    expect(screen.getByText('0')).toBeVisible();
    expect(screen.getAllByText('-')).toHaveLength(2);
    expect(
      screen.queryByRole('row', { name: /Total/ })
    ).not.toBeInTheDocument();
  });

  it('shows singular SKU count and the dispatched date-time alone when the sender is unknown', () => {
    setup({
      transfer: {
        ...transfer,
        dispatchedBy: null,
        transferEntries: [transfer.transferEntries[0]],
      },
    });

    expect(screen.getByText('1 SKU')).toBeVisible();
    expect(screen.getByText('1')).toBeVisible();
    expect(screen.getByText('30 Oct 2026, 09:00')).toBeVisible();
  });
});
