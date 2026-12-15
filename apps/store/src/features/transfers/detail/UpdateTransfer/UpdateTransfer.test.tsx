import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { acceptTransfer, updateTransfer } from '@/lib/client/api/transfers';
import { clientRoutes } from '@/lib/client/routes';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferDetails } from '@/lib/domain/transfers/types';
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
  updateTransfer: vi.fn(),
}));

const acceptTransferMock = vi.mocked(acceptTransfer);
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
  completedAt: null,
  completedBy: null,
  createdAt: '2026-11-17T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-11-17T10:00:00Z',
  updatedBy: 'owner@example.test',
  totalPrice: null,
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
      totalPrice: null,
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
    expect(
      screen.getByText('Updated: Nov 17, 2026, 10:00 AM · owner@example.test')
    ).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Products to transfer' })
    ).toBeVisible();
    expect(screen.getByText('1')).toBeVisible();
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

  it('previews the row total from the saved unit price and takes the saved price after saving', async () => {
    const savedEntry = { ...transfer.transferEntries[0], totalPrice: 25 };
    updateTransferMock.mockResolvedValue({
      ok: true,
      data: {
        ...transfer,
        totalPrice: 46,
        transferEntries: [{ ...savedEntry, quantity: 8, totalPrice: 46 }],
        version: 2,
      },
    });
    const user = userEvent.setup();
    setup({ transfer: { ...transfer, transferEntries: [savedEntry] } });

    const quantity = screen.getByRole('textbox', {
      name: 'Quantity for row 1',
    });
    const row = quantity.closest('tr') as HTMLElement;
    expect(within(row).getByText('$25.00')).toBeVisible();

    await user.clear(quantity);
    await user.type(quantity, '8');
    expect(within(row).getByText('$40.00')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('$46.00')).toBeVisible();
    expect(screen.queryByText('$40.00')).not.toBeInTheDocument();
  });

  it('formats the row total and the update log with the Store locale', () => {
    const { setup: setupUk } = prepareStoreSetup({
      component: UpdateTransfer,
      props: {
        transfer: {
          ...transfer,
          transferEntries: [{ ...transfer.transferEntries[0], totalPrice: 40 }],
        },
      },
      locale: 'uk-UA',
    });
    setupUk();

    const row = screen
      .getByRole('textbox', { name: 'Quantity for row 1' })
      .closest('tr') as HTMLElement;
    expect(within(row).getByText(/^40,00\sUSD$/)).toBeVisible();
    expect(
      screen.getByText('Updated: 17 лист. 2026 р., 10:00 · owner@example.test')
    ).toBeVisible();
  });

  it('shows no row total without a saved price', () => {
    setup();

    const row = screen
      .getByRole('textbox', { name: 'Quantity for row 1' })
      .closest('tr') as HTMLElement;
    expect(within(row).queryByText(/\$/)).not.toBeInTheDocument();
  });

  it('does not limit saved rows without a known available quantity', () => {
    setup();

    expect(
      screen.queryByRole('button', { name: 'Use all available for row 1' })
    ).not.toBeInTheDocument();
  });

  it('shows a placeholder for statuses without a detail view yet', () => {
    setup({
      transfer: { ...transfer, status: TRANSFER_STATUS.REJECTED },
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
