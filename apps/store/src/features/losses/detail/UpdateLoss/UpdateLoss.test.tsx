import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { updateLoss } from '@/lib/client/api/losses';
import { getWarehouses } from '@/lib/client/api/warehouses';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { lossesQueryKeys } from '@/lib/query/losses/lossesQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { UpdateLoss } from './UpdateLoss';

vi.mock('@/lib/client/api/losses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/losses')>(
    '@/lib/client/api/losses'
  )),
  updateLoss: vi.fn(),
}));

vi.mock('@/lib/client/api/warehouses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/warehouses')>(
    '@/lib/client/api/warehouses'
  )),
  getWarehouses: vi.fn(),
}));

const updateLossMock = vi.mocked(updateLoss);
const getWarehousesMock = vi.mocked(getWarehouses);

const savedLoss: LossDetails = {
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
  version: 1,
  lossEntries: [
    {
      id: 17,
      productVariant: {
        id: 11,
        name: 'Jasmine Rice 5kg',
        sku: 'RICE-5KG',
        barcode: '4820019200014',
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

const { setup } = prepareStoreSetup({
  component: UpdateLoss,
  props: { loss: savedLoss },
});

const getQuantity = (row: number) =>
  screen.getByRole('textbox', { name: `Quantity for row ${row}` });

describe('UpdateLoss', () => {
  beforeEach(() => {
    updateLossMock.mockReset();
    getWarehousesMock.mockReset();
  });

  it('opens a draft in the editor with its saved values', () => {
    setup();

    expect(screen.getByRole('heading', { name: 'LOS-009' })).toBeVisible();
    expect(screen.getByText('Draft')).toBeVisible();
    expect(screen.getByRole('combobox', { name: /Warehouse/ })).toHaveValue(
      'Main Warehouse'
    );
    expect(screen.getByRole('textbox', { name: /Loss number/ })).toHaveValue(
      'LOS-009'
    );
    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toHaveValue('Jasmine Rice 5kg · RICE-5KG');
    expect(getQuantity(1)).toHaveValue('20');
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
  });

  it('keeps the invalid quantity with its product after bulk deletion without replaying submit focus', async () => {
    const user = userEvent.setup();
    const first = savedLoss.lossEntries[0];
    setup({
      loss: {
        ...savedLoss,
        lossEntries: [
          first,
          {
            ...first,
            id: 18,
            productVariant: { ...first.productVariant, id: 12, name: 'Oil' },
          },
        ],
      },
    });
    expect(
      screen.queryByRole('button', { name: /Use all available/ })
    ).not.toBeInTheDocument();
    await user.clear(getQuantity(2));
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(getQuantity(2)).toHaveFocus());
    const checkbox = screen.getByRole('checkbox', {
      name: /Select Jasmine Rice/,
    });
    await user.click(checkbox);
    expect(checkbox).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toHaveValue('Oil · RICE-5KG');
    expect(getQuantity(1)).toHaveAccessibleDescription('Quantity is required');
    await user.click(
      screen.getByRole('button', { name: 'Go to first product error' })
    );
    await waitFor(() => expect(getQuantity(1)).toHaveFocus());
    await user.type(getQuantity(1), '5');
    expect(
      screen.queryByRole('button', { name: 'Go to first product error' })
    ).not.toBeInTheDocument();
    expect(updateLossMock).not.toHaveBeenCalled();
  });

  it('does not send a request when nothing changed', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('No changes to save.')).toBeVisible();
    expect(updateLossMock).not.toHaveBeenCalled();
  });

  it.each([
    'Save draft',
    'Finalize loss',
  ])('blocks deletion while %s is pending', async (action) => {
    const response =
      Promise.withResolvers<Awaited<ReturnType<typeof updateLoss>>>();
    updateLossMock.mockReturnValue(response.promise);
    const user = userEvent.setup();
    setup();

    await user.type(screen.getByRole('textbox', { name: 'Comment' }), 'Note');
    await user.click(screen.getByRole('button', { name: action }));
    if (action === 'Finalize loss') {
      await user.click(
        within(screen.getByRole('dialog', { name: action })).getByRole(
          'button',
          { name: action }
        )
      );
    }
    await waitFor(() => expect(updateLossMock).toHaveBeenCalledTimes(1));

    const actions = screen.getByRole('button', { name: 'Actions for LOS-009' });
    expect(actions).toBeDisabled();
    await user.click(actions);
    expect(screen.queryByRole('menuitem', { name: 'Delete loss' })).toBeNull();

    response.resolve({
      ok: false,
      error: { status: 500, message: 'Could not update the loss.' },
    });
    await waitFor(() => expect(actions).toBeEnabled());
    await user.click(actions);
    expect(
      await screen.findByRole('menuitem', { name: 'Delete loss' })
    ).toBeVisible();
  });

  it('saves changed fields against the loaded version and keeps editing', async () => {
    const user = userEvent.setup();
    const updatedLoss = {
      ...savedLoss,
      version: 2,
      lossEntries: [{ ...savedLoss.lossEntries[0], quantity: 5 }],
    };
    updateLossMock.mockResolvedValue({ ok: true, data: updatedLoss });
    const { queryClient } = setup();
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

    await user.clear(getQuantity(1));
    await user.type(getQuantity(1), '5');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('Loss draft saved.')).toBeVisible();
    expect(updateLossMock).toHaveBeenCalledExactlyOnceWith({
      lossId: 9,
      expectedVersion: 1,
      lossEntries: [
        {
          productVariantId: 11,
          quantity: 5,
          comment: null,
        },
      ],
    });
    expect(queryClient.getQueryData(lossesQueryKeys.detail(9))).toEqual(
      updatedLoss
    );
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: lossesQueryKeys.list,
    });
    expect(getQuantity(1)).toHaveValue('5');

    await user.clear(getQuantity(1));
    await user.type(getQuantity(1), '4');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() =>
      expect(updateLossMock).toHaveBeenLastCalledWith(
        expect.objectContaining({ expectedVersion: 2 })
      )
    );
  });

  it('shows the read-only loss after finalizing and refreshes the stock', async () => {
    const user = userEvent.setup();
    const completedLoss = {
      ...savedLoss,
      status: LOSS_STATUS.COMPLETED,
      totalPrice: 560,
      version: 2,
      lossEntries: [{ ...savedLoss.lossEntries[0], totalPrice: 560 }],
    };
    updateLossMock.mockResolvedValue({ ok: true, data: completedLoss });
    const { queryClient } = setup();
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(screen.getByRole('button', { name: 'Finalize loss' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Finalize loss' })).getByRole(
        'button',
        { name: 'Finalize loss' }
      )
    );

    expect(
      await screen.findByRole('table', { name: 'Loss entries' })
    ).toBeVisible();
    expect(updateLossMock).toHaveBeenCalledExactlyOnceWith({
      lossId: 9,
      expectedVersion: 1,
      status: LOSS_STATUS.COMPLETED,
    });
    expect(screen.getByText('Completed', { ignore: 'dt *' })).toBeVisible();
    expect(screen.getByRole('row', { name: 'Total $560.00' })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Save draft' })
    ).not.toBeInTheDocument();
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: warehousesQueryKeys.stock(4),
    });
  });

  it('keeps edits, shows the backend error, and refreshes the loss on 409 conflict', async () => {
    const user = userEvent.setup();
    updateLossMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Loss was modified by another request.',
        code: 'OPTIMISTIC_LOCK_CONFLICT',
      },
    });
    const { queryClient } = setup();
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

    await user.clear(getQuantity(1));
    await user.type(getQuantity(1), '7');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(
      await screen.findByText('Loss was modified by another request.')
    ).toBeVisible();
    expect(getQuantity(1)).toHaveValue('7');
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: lossesQueryKeys.detail(9),
      exact: true,
    });
  });

  it('binds INVENTORY_LOSS_NUMBER_ALREADY_EXISTS to lossNumber without refreshing on 409', async () => {
    const user = userEvent.setup();
    updateLossMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Inventory loss with this number already exists.',
        code: 'INVENTORY_LOSS_NUMBER_ALREADY_EXISTS',
      },
    });
    const { queryClient } = setup();
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

    const lossNumber = screen.getByRole('textbox', { name: /Loss number/ });
    await user.clear(lossNumber);
    await user.type(lossNumber, 'LOS-010');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(
      await screen.findByText('A loss with this number already exists')
    ).toBeVisible();
    expect(lossNumber).toHaveAccessibleDescription(
      'A loss with this number already exists'
    );
    expect(invalidateQueries).not.toHaveBeenCalled();
  });

  it('allows reviewing a newer remote draft version and saving against it', async () => {
    const user = userEvent.setup();
    const { renderResult } = setup();
    const remoteDraft: LossDetails = {
      ...savedLoss,
      version: 2,
      comment: 'Updated remotely',
    };

    await user.clear(getQuantity(1));
    await user.type(getQuantity(1), '8');

    renderResult.rerender({ loss: remoteDraft });

    expect(await screen.findByText('Loss changed')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Review updates' }));
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));

    expect(getQuantity(1)).toHaveValue('8');
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'Updated remotely'
    );

    updateLossMock.mockResolvedValue({
      ok: true,
      data: {
        ...remoteDraft,
        version: 3,
        lossEntries: [{ ...remoteDraft.lossEntries[0], quantity: 8 }],
      },
    });
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() =>
      expect(updateLossMock).toHaveBeenCalledWith(
        expect.objectContaining({ expectedVersion: 2 })
      )
    );
  });

  it('locks saving when the loss is finalized remotely while editing', async () => {
    const user = userEvent.setup();
    const { renderResult } = setup();

    await user.clear(getQuantity(1));
    await user.type(getQuantity(1), '8');

    renderResult.rerender({
      loss: {
        ...savedLoss,
        status: LOSS_STATUS.COMPLETED,
        version: 2,
      },
    });

    expect(await screen.findByText('Loss finalized')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Finalize loss' })
    ).toBeDisabled();
  });

  it('names both warehouses when reviewing a product conflict and applies the selected pair', async () => {
    const user = userEvent.setup();
    const { renderResult } = setup();

    await user.clear(getQuantity(1));
    await user.type(getQuantity(1), '8');
    renderResult.rerender({
      loss: {
        ...savedLoss,
        warehouse: { ...savedLoss.warehouse, id: 5, name: 'North Hub' },
        version: 2,
      },
    });

    await user.click(screen.getByRole('button', { name: 'Review updates' }));
    expect(
      screen.getByRole('radio', { name: /Your product list.*Main Warehouse/ })
    ).toBeVisible();
    await user.click(
      screen.getByRole('radio', { name: /Saved product list.*North Hub/ })
    );
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));

    expect(screen.getByRole('combobox', { name: /Warehouse/ })).toHaveValue(
      'North Hub'
    );
    expect(getQuantity(1)).toHaveValue('20');
  });

  it('shows a draft status explanation for draft losses', () => {
    setup();

    expect(screen.getByRole('note')).toHaveTextContent(
      'Draft. Stock has not been written off from the warehouse yet. You can edit all details or delete this draft until you finalize it.'
    );
  });

  it('renders a completed loss without editing controls', () => {
    setup({ loss: { ...savedLoss, status: LOSS_STATUS.COMPLETED } });

    expect(screen.getByRole('table', { name: 'Loss entries' })).toBeVisible();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });
});
