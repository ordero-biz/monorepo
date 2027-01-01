import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  acceptTransfer,
  receiveTransferReturn,
  rejectTransfer,
  updateTransfer,
} from '@/lib/client/api/transfers';
import { clientRoutes } from '@/lib/client/routes';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type {
  TransferDetails,
  TransferStatus,
} from '@/lib/domain/transfers/types';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { transfersQueryKeys } from '@/lib/query/transfers/transfersQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { UpdateTransfer } from './UpdateTransfer';

vi.mock('@/lib/client/api/transfers', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/transfers')>(
    '@/lib/client/api/transfers'
  )),
  acceptTransfer: vi.fn(),
  receiveTransferReturn: vi.fn(),
  rejectTransfer: vi.fn(),
  updateTransfer: vi.fn(),
}));

const acceptTransferMock = vi.mocked(acceptTransfer);
const receiveTransferReturnMock = vi.mocked(receiveTransferReturn);
const rejectTransferMock = vi.mocked(rejectTransfer);
const updateTransferMock = vi.mocked(updateTransfer);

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
  status: TRANSFER_STATUS.DRAFT,
  comment: null,
  dispatchedAt: null,
  dispatchedBy: null,
  rejectedAt: null,
  rejectedBy: null,
  rejectionReason: null,
  rejectionComment: null,
  totalPrice: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-11-17T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-11-17T10:00:00Z',
  updatedBy: 'owner@example.test',
  transferEntries: [
    {
      id: 17,
      productVariant: { id: 11, name: 'Rice', sku: 'GR-1', barcode: '' },
      unitOfMeasurement: {
        id: 4,
        name: 'Bag',
        symbol: 'bag',
        status: 'ACTIVE',
        comment: null,
      },
      quantity: 5,
      availableQuantity: null,
      receivedQuantity: null,
      comment: null,
    },
  ],
  version: 1,
};

const { setup } = prepareStoreSetup({
  component: UpdateTransfer,
  props: { transfer },
});

describe('UpdateTransfer', () => {
  beforeEach(() => {
    acceptTransferMock.mockReset();
    receiveTransferReturnMock.mockReset();
    rejectTransferMock.mockReset();
    updateTransferMock.mockReset();
  });

  it('shows the draft header, breadcrumb and editor', () => {
    setup();

    expect(
      screen.getByRole('heading', { name: 'Weekend restock' })
    ).toBeVisible();
    expect(screen.getByText('Draft')).toBeVisible();
    const breadcrumb = screen.getByRole('navigation', { name: 'Breadcrumb' });
    expect(
      within(breadcrumb).getByRole('link', { name: 'Transfers' })
    ).toHaveAttribute('href', clientRoutes.transfers);
    expect(within(breadcrumb).getByText('Weekend restock')).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(screen.getByRole('note')).toHaveTextContent(
      'Nothing has left the warehouse yet.'
    );
    expect(screen.getByRole('form', { name: 'Transfer' })).toBeVisible();
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      ['Estimated value · at cost', 'Created', 'Updated']
    );
    expect(
      screen.getAllByRole('definition').map((item) => item.textContent)
    ).toEqual([
      '-',
      'Nov 17, 2026, 10:00 AM · owner@example.test',
      'Nov 17, 2026, 10:00 AM · owner@example.test',
    ]);
    expect(
      screen.getByRole('heading', { name: 'Products to transfer' })
    ).toBeVisible();
    expect(screen.getByText('1')).toBeVisible();
  });

  it('keeps a rejected quantity on the surviving row after deleting the preceding product', async () => {
    const user = userEvent.setup();
    const first = transfer.transferEntries[0];
    setup({
      transfer: {
        ...transfer,
        transferEntries: [
          first,
          {
            ...first,
            id: first.id + 1,
            productVariant: { ...first.productVariant, id: 12, name: 'Oil' },
          },
        ],
      },
    });
    updateTransferMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          'transferEntries.1.quantity': {
            code: 'TRANSFER_ENTRY_QTY_EXCEEDS_AVAILABLE',
          },
        },
      },
    });
    await user.type(screen.getByLabelText('Comment for row 2'), 'Check');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Quantity for row 2')).toHaveFocus()
    );
    await user.click(screen.getByRole('checkbox', { name: 'Select Rice' }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const quantity = screen.getByLabelText('Quantity for row 1');
    expect(quantity).toHaveAccessibleDescription('This field needs attention.');
    expect(screen.getByLabelText('Comment for row 1')).toHaveValue('Check');
    await user.click(
      screen.getByRole('button', { name: 'Go to first product error' })
    );
    await waitFor(() => expect(quantity).toHaveFocus());
    await user.clear(quantity);
    await user.type(quantity, '3');
    expect(
      screen.queryByText('This field needs attention.')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Go to first product error' })
    ).not.toBeInTheDocument();
  });

  it('restores the available quantity of saved rows', async () => {
    const user = userEvent.setup();
    setup({
      transfer: {
        ...transfer,
        transferEntries: [
          { ...transfer.transferEntries[0], availableQuantity: 12 },
        ],
      },
    });

    const quantity = screen.getByRole('textbox', {
      name: 'Quantity for row 1',
    });
    const row = quantity.closest('tr') as HTMLElement;
    expect(within(row).getByText('12')).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Use all available for row 1' })
    ).toBeVisible();

    await user.clear(quantity);
    await user.type(quantity, '13');
    await user.tab();
    expect(quantity).toHaveAccessibleDescription('Only 12 available');
  });

  it('formats the update log with the Store locale', () => {
    const { setup: setupUk } = prepareStoreSetup({
      component: UpdateTransfer,
      props: { transfer },
      locale: 'uk-UA',
    });
    setupUk();

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(
      ['Estimated value · at cost', 'Created', 'Updated']
    );
    expect(
      screen.getAllByRole('definition').map((item) => item.textContent)
    ).toEqual([
      '-',
      '17 лист. 2026 р., 10:00 · owner@example.test',
      '17 лист. 2026 р., 10:00 · owner@example.test',
    ]);
  });

  it('hides the use-all-available action when a restored row has zero available stock', () => {
    setup({
      transfer: {
        ...transfer,
        transferEntries: [
          { ...transfer.transferEntries[0], availableQuantity: 0 },
        ],
      },
    });

    const quantity = screen.getByRole('textbox', {
      name: 'Quantity for row 1',
    });
    const row = quantity.closest('tr') as HTMLElement;
    expect(within(row).getByText('0')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Use all available for row 1' })
    ).not.toBeInTheDocument();
  });

  it('does not limit saved rows without a known available quantity', () => {
    setup();

    expect(
      screen.queryByRole('button', { name: 'Use all available for row 1' })
    ).not.toBeInTheDocument();
  });

  it('shows a placeholder for statuses without a detail view yet', () => {
    setup({
      // The backend can return statuses that Store does not support yet.
      transfer: { ...transfer, status: 'CANCELLED' as TransferStatus },
    });

    expect(
      screen.getByText(
        'Details for this transfer status are not available yet.'
      )
    ).toBeVisible();
    expect(
      screen.queryByRole('table', { name: 'Transfer entries' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('form', { name: 'Transfer' })
    ).not.toBeInTheDocument();
  });

  it('shows the completed detail instead of the editor for a completed transfer', () => {
    setup({
      transfer: { ...transfer, status: TRANSFER_STATUS.COMPLETED },
    });

    expect(screen.getByText('Completed')).toBeVisible();
    expect(
      screen.getByRole('table', { name: 'Transfer entries' })
    ).toBeVisible();
    expect(
      screen.queryByRole('form', { name: 'Transfer' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Receive' })
    ).not.toBeInTheDocument();
  });

  it('shows the in-progress detail instead of the editor for an in-transit transfer', () => {
    setup({
      transfer: { ...transfer, status: TRANSFER_STATUS.IN_TRANSIT },
    });

    expect(screen.getByText('In transit')).toBeVisible();
    expect(
      screen.getByRole('table', { name: 'Transfer entries' })
    ).toBeVisible();
    expect(screen.getByRole('note')).toHaveTextContent(
      'In transit. Stock has been deducted from Main Warehouse and is locked until received at East Warehouse.'
    );
    expect(
      screen.queryByRole('form', { name: 'Transfer' })
    ).not.toBeInTheDocument();
  });

  it('rejects an in-transit transfer and shows its rejected detail', async () => {
    const inTransitTransfer = {
      ...transfer,
      status: TRANSFER_STATUS.IN_TRANSIT,
      version: 2,
    };
    const rejectedTransfer = {
      ...inTransitTransfer,
      status: TRANSFER_STATUS.REJECTED,
      rejectedAt: '2026-11-18T10:00:00Z',
      rejectedBy: 'receiver@example.test',
      rejectionReason: 'Damaged products',
      version: 3,
    };
    rejectTransferMock.mockResolvedValue({ ok: true, data: rejectedTransfer });
    const user = userEvent.setup();
    const { queryClient } = setup({ transfer: inTransitTransfer });
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

    await user.type(
      screen.getByRole('textbox', { name: 'Received quantity of Rice' }),
      '4'
    );
    await user.click(screen.getByRole('button', { name: 'Reject' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Reject transfer Weekend restock?',
    });
    await user.click(within(dialog).getByRole('combobox', { name: 'Reason' }));
    await user.click(
      await screen.findByRole('option', { name: 'Damaged products' })
    );
    await user.click(
      within(dialog).getByRole('button', { name: 'Reject transfer' })
    );

    expect(await screen.findByText('Rejection reason')).toBeVisible();
    expect(screen.getByText('Damaged products')).toBeVisible();
    expect(rejectTransferMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      rejectionReason: 'Damaged products',
    });
    expect(
      screen.queryByRole('button', { name: 'Receive' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: 'Received quantity of Rice' })
    ).toHaveValue('');
    expect(queryClient.getQueryData(transfersQueryKeys.detail(5))).toEqual(
      rejectedTransfer
    );
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: transfersQueryKeys.list,
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: warehousesQueryKeys.detail(2),
    });
  });

  it('receives a rejected transfer back and refreshes both warehouses', async () => {
    const rejectedTransfer = {
      ...transfer,
      status: TRANSFER_STATUS.REJECTED,
      version: 3,
    };
    const returnedTransfer = {
      ...rejectedTransfer,
      status: TRANSFER_STATUS.RETURNED,
      version: 4,
    };
    receiveTransferReturnMock.mockResolvedValue({
      ok: true,
      data: returnedTransfer,
    });
    const user = userEvent.setup();
    const { queryClient } = setup({ transfer: rejectedTransfer });
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(screen.getByRole('button', { name: 'Match all sent' }));
    await user.click(screen.getByRole('button', { name: 'Receive return' }));
    await user.click(
      within(
        await screen.findByRole('dialog', {
          name: 'Receive return of Weekend restock?',
        })
      ).getByRole('button', { name: 'Receive return' })
    );

    await waitFor(() =>
      expect(queryClient.getQueryData(transfersQueryKeys.detail(5))).toEqual(
        returnedTransfer
      )
    );
    expect(acceptTransferMock).not.toHaveBeenCalled();
    expect(
      screen.queryByRole('button', { name: 'Receive return' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('table', { name: 'Transfer entries' })
    ).toBeVisible();
    for (const warehouseId of [1, 2]) {
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: warehousesQueryKeys.stock(warehouseId),
      });
    }
  });

  it('refreshes the transfer detail when receiving a return fails with a conflict', async () => {
    const rejectedTransfer = {
      ...transfer,
      status: TRANSFER_STATUS.REJECTED,
      version: 3,
    };
    receiveTransferReturnMock.mockResolvedValue({
      ok: false,
      error: { status: 409, message: 'Return was already received.' },
    });
    const user = userEvent.setup();
    const { queryClient } = setup({ transfer: rejectedTransfer });
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(screen.getByRole('button', { name: 'Match all sent' }));
    await user.click(screen.getByRole('button', { name: 'Receive return' }));
    await user.click(
      within(
        await screen.findByRole('dialog', {
          name: 'Receive return of Weekend restock?',
        })
      ).getByRole('button', { name: 'Receive return' })
    );

    expect(
      await screen.findByText('Return was already received.')
    ).toBeVisible();
    await waitFor(() =>
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: transfersQueryKeys.detail(5),
        exact: true,
      })
    );
  });

  it('refreshes the transfer detail when rejection fails with a conflict', async () => {
    const inTransitTransfer = {
      ...transfer,
      status: TRANSFER_STATUS.IN_TRANSIT,
      version: 2,
    };
    rejectTransferMock.mockResolvedValue({
      ok: false,
      error: { status: 409, message: 'Transfer was already received.' },
    });
    const user = userEvent.setup();
    const { queryClient } = setup({ transfer: inTransitTransfer });
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(screen.getByRole('button', { name: 'Reject' }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Reject transfer Weekend restock?',
    });
    await user.click(
      within(dialog).getByRole('button', { name: 'Reject transfer' })
    );

    expect(
      await screen.findByText('Transfer was already received.')
    ).toBeVisible();
    await waitFor(() =>
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: transfersQueryKeys.detail(5),
        exact: true,
      })
    );
  });

  it('caches the saved draft, refreshes the list and saves against the new version', async () => {
    const savedTransfer = {
      ...transfer,
      transferNumber: 'Monday restock',
      version: 2,
    };
    updateTransferMock
      .mockResolvedValueOnce({ ok: true, data: savedTransfer })
      .mockResolvedValueOnce({
        ok: true,
        data: { ...savedTransfer, comment: 'Fragile', version: 3 },
      });
    const user = userEvent.setup();
    const { queryClient } = setup();
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

    const nameInput = screen.getByRole('textbox', { name: 'Name' });
    await user.clear(nameInput);
    await user.type(nameInput, 'Monday restock');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    // The button label returns once the save, cache update and reset finish.
    await screen.findByRole('button', { name: 'Save draft' });
    expect(queryClient.getQueryData(transfersQueryKeys.detail(5))).toEqual(
      savedTransfer
    );
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: transfersQueryKeys.list,
    });
    expect(invalidateQueries).not.toHaveBeenCalledWith({
      queryKey: warehousesQueryKeys.stock(1),
    });

    await user.type(
      screen.getByRole('textbox', { name: 'Comment' }),
      'Fragile'
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() =>
      expect(updateTransferMock).toHaveBeenLastCalledWith({
        transferId: 5,
        expectedVersion: 2,
        comment: 'Fragile',
      })
    );
  });

  it('replaces the estimated value with the saved one', async () => {
    updateTransferMock.mockResolvedValue({
      ok: true,
      data: { ...transfer, comment: 'Fragile', totalPrice: 46, version: 2 },
    });
    const user = userEvent.setup();
    setup({ transfer: { ...transfer, totalPrice: 25 } });

    expect(screen.getByText('Estimated value · at cost')).toBeVisible();
    expect(screen.getByText('$25.00')).toBeVisible();

    await user.type(
      screen.getByRole('textbox', { name: 'Comment' }),
      'Fragile'
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('$46.00')).toBeVisible();
  });

  it('follows a refreshed estimate of the same version without losing edits', async () => {
    const user = userEvent.setup();
    const { renderResult } = setup();

    expect(
      screen.getByText('Estimated value · at cost').closest('dl')
    ).toHaveTextContent(/-$/);
    await user.type(
      screen.getByRole('textbox', { name: 'Comment' }),
      'Fragile'
    );
    renderResult.rerender({ transfer: { ...transfer, totalPrice: 25 } });

    expect(screen.getByText('$25.00')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'Fragile'
    );
  });

  it('refreshes both warehouses after starting the transfer', async () => {
    updateTransferMock.mockResolvedValue({
      ok: true,
      data: { ...transfer, status: TRANSFER_STATUS.IN_TRANSIT, version: 2 },
    });
    const user = userEvent.setup();
    const { queryClient } = setup();
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(screen.getByRole('button', { name: 'Transfer' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Start transfer' })).getByRole(
        'button',
        { name: 'Start transfer' }
      )
    );

    expect(
      await screen.findByRole('table', { name: 'Transfer entries' })
    ).toBeVisible();
    for (const warehouseId of [1, 2]) {
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: warehousesQueryKeys.stock(warehouseId),
      });
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: warehousesQueryKeys.detail(warehouseId),
      });
    }
  });

  it('caches the received transfer and refreshes both warehouses after receiving', async () => {
    const inTransitTransfer = {
      ...transfer,
      status: TRANSFER_STATUS.IN_TRANSIT,
      version: 2,
    };
    const receivedTransfer = {
      ...transfer,
      status: TRANSFER_STATUS.COMPLETED,
      version: 3,
    };
    acceptTransferMock.mockResolvedValue({ ok: true, data: receivedTransfer });
    const user = userEvent.setup();
    const { queryClient } = setup({ transfer: inTransitTransfer });
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(
      screen.getByRole('button', { name: 'Match sent quantity for Rice' })
    );
    await user.click(screen.getByRole('button', { name: 'Receive' }));
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Receive transfer' })
      ).getByRole('button', { name: 'Receive transfer' })
    );

    expect(await screen.findByText('Completed')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Receive' })
    ).not.toBeInTheDocument();
    expect(
      queryClient.getQueryData(transfersQueryKeys.detail(transfer.id))
    ).toEqual(receivedTransfer);
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: transfersQueryKeys.list,
    });
    for (const warehouseId of [1, 2]) {
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: warehousesQueryKeys.stock(warehouseId),
      });
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: warehousesQueryKeys.detail(warehouseId),
      });
    }
  });
});
