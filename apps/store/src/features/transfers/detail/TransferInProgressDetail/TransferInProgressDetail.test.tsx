import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { acceptTransfer } from '@/lib/client/api/transfers';
import { getWarehouseDetailRoute } from '@/lib/client/routes';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { TransferInProgressDetail } from './TransferInProgressDetail';

vi.mock('@/lib/client/api/transfers', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/transfers')>(
    '@/lib/client/api/transfers'
  )),
  acceptTransfer: vi.fn(),
}));

const acceptTransferMock = vi.mocked(acceptTransfer);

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

const matchAllSentQuantities = async (
  user: ReturnType<typeof userEvent.setup>
) => {
  for (const name of ['Jasmine Rice 5kg', 'Rice sample']) {
    await user.click(
      screen.getByRole('button', { name: `Match sent quantity for ${name}` })
    );
  }
};

const { setup } = prepareStoreSetup({
  component: TransferInProgressDetail,
  props: { transfer, onReceived: vi.fn() },
});

describe('TransferInProgressDetail', () => {
  beforeEach(() => {
    acceptTransferMock.mockReset();
  });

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
    ).toHaveValue('');
    expect(
      within(rice).getByRole('button', {
        name: 'Match sent quantity for Jasmine Rice 5kg',
      })
    ).toBeEnabled();
    expect(within(rice).getByText('-')).toBeVisible();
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
    ).toHaveValue('');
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
    expect(within(actions).getAllByRole('button')).toHaveLength(2);
    expect(
      within(actions).getByRole('button', { name: 'Match all sent' })
    ).toBeEnabled();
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
    await user.type(input, '1');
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
    expect(
      screen.getByRole('button', { name: 'Match all sent' })
    ).toBeDisabled();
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

  it('starts received quantities empty and requires them before confirming', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Receive' }));

    expect(
      await screen.findAllByText('Received quantity is required')
    ).toHaveLength(2);
    expect(
      screen.queryByRole('dialog', { name: 'Receive transfer' })
    ).not.toBeInTheDocument();
    expect(acceptTransferMock).not.toHaveBeenCalled();
  });

  it('fills every received quantity when Match all sent is clicked without submitting', async () => {
    const user = userEvent.setup();
    setup();

    const matchAllButton = screen.getByRole('button', {
      name: 'Match all sent',
    });
    expect(matchAllButton).toBeEnabled();

    await user.click(matchAllButton);

    expect(
      screen.getByRole('textbox', {
        name: 'Received quantity of Jasmine Rice 5kg',
      })
    ).toHaveValue('1,200');
    expect(
      screen.getByRole('textbox', {
        name: 'Received quantity of Rice sample',
      })
    ).toHaveValue('5');
    expect(matchAllButton).toBeDisabled();
    expect(
      screen.queryByRole('dialog', { name: 'Receive transfer' })
    ).not.toBeInTheDocument();
    expect(acceptTransferMock).not.toHaveBeenCalled();
  });

  it('allows receiving after filling in required errors shown on submit', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Receive' }));
    expect(
      await screen.findAllByText('Received quantity is required')
    ).toHaveLength(2);

    await matchAllSentQuantities(user);
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    expect(
      await screen.findByRole('dialog', { name: 'Receive transfer' })
    ).toBeVisible();
  });

  it('asks to confirm finalizing before receiving a transfer with matching quantities', async () => {
    const user = userEvent.setup();
    const { onReceived } = setup({ onReceived: vi.fn() });

    await matchAllSentQuantities(user);
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    const dialog = await screen.findByRole('dialog', {
      name: 'Receive transfer',
    });
    expect(dialog).toHaveTextContent(
      'Are you sure you want to receive and finalize this transfer? The products will be added to East Warehouse stock.'
    );
    expect(dialog).toHaveTextContent(
      'This action cannot be undone. The transfer will no longer be editable.'
    );

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Receive transfer' })
      ).not.toBeInTheDocument()
    );
    expect(acceptTransferMock).not.toHaveBeenCalled();
    expect(onReceived).not.toHaveBeenCalled();
  });

  it('accepts the transfer with its sent and received quantities once confirmed', async () => {
    const receivedTransfer = {
      ...transfer,
      status: TRANSFER_STATUS.COMPLETED,
      version: 3,
    };
    acceptTransferMock.mockResolvedValue({ ok: true, data: receivedTransfer });
    const user = userEvent.setup();
    const { onReceived } = setup({ onReceived: vi.fn() });

    await matchAllSentQuantities(user);
    await user.click(screen.getByRole('button', { name: 'Receive' }));
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Receive transfer' })
      ).getByRole('button', { name: 'Receive transfer' })
    );

    await waitFor(() =>
      expect(onReceived).toHaveBeenCalledWith(receivedTransfer)
    );
    expect(acceptTransferMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      transferEntries: [
        { transferEntryId: 17, sentQuantity: 1200, receivedQuantity: 1200 },
        { transferEntryId: 18, sentQuantity: 5, receivedQuantity: 5 },
      ],
    });
    expect(
      await screen.findByText(
        'Transfer received. Products were added to stock.'
      )
    ).toBeVisible();
  });

  it('shows the required error instead of confirming when a received quantity is empty', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('button', {
        name: 'Match sent quantity for Jasmine Rice 5kg',
      })
    );
    await user.click(screen.getByRole('button', { name: 'Receive' }));

    expect(
      await screen.findByText('Received quantity is required')
    ).toBeVisible();
    expect(
      screen.queryByRole('dialog', { name: 'Receive transfer' })
    ).not.toBeInTheDocument();
  });
});
