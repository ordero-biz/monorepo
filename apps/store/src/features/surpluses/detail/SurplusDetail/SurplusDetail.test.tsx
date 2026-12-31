import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  deleteSurplus,
  getSurplus,
  updateSurplus,
} from '@/lib/client/api/surpluses';
import { clientRoutes, getSurplusDetailRoute } from '@/lib/client/routes';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { surplusesQueryKeys } from '@/lib/query/surpluses/surplusesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SurplusDetail } from './SurplusDetail';

const routerReplaceMock = vi.fn();

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  useRouter: () => ({
    replace: routerReplaceMock,
  }),
}));

vi.mock('@/lib/client/api/surpluses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/surpluses')>(
    '@/lib/client/api/surpluses'
  )),
  deleteSurplus: vi.fn(),
  getSurplus: vi.fn(),
  updateSurplus: vi.fn(),
}));

const deleteSurplusMock = vi.mocked(deleteSurplus);
const getSurplusMock = vi.mocked(getSurplus);
const updateSurplusMock = vi.mocked(updateSurplus);

const { setup } = prepareStoreSetup({
  component: SurplusDetail,
  props: {
    surplusId: '9',
  },
});

const surplus = {
  comment: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-28T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-28T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouseTransfer: null,
  type: 'MANUAL',
  warehouse: { id: 2, name: 'Main Warehouse', status: 'ACTIVE' },
  status: SURPLUS_STATUS.DRAFT,
  surplusNumber: 'SUR-009',

  totalPrice: 10,
  surplusEntries: [
    {
      comment: null,

      id: 17,
      productVariant: {
        sku: '',
        barcode: '',
        id: 11,
        name: 'Rice',
      },
      unitOfMeasurement: { id: 3, name: 'Bag', status: 'ACTIVE' },
      quantity: 2,
      unitCost: 5,
    },
  ],
  version: 1,
} satisfies SurplusDetails;

describe('SurplusDetail', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  beforeEach(() => {
    deleteSurplusMock.mockReset();
    getSurplusMock.mockReset();
    routerReplaceMock.mockReset();
    updateSurplusMock.mockReset();
  });

  it('shows a loading state while the surplus is requested', () => {
    getSurplusMock.mockReturnValue(new Promise(() => {}));

    setup();

    expect(screen.getByText('Loading surplus...')).toBeVisible();
  });

  it('opens the saved surplus in the editor', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });

    setup();

    expect(
      await screen.findByRole('textbox', { name: 'Surplus number' })
    ).toHaveValue('SUR-009');
    expect(getSurplusMock).toHaveBeenCalledWith('9');
  });

  it('displays completed surpluses without opening the editor', async () => {
    getSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...surplus, status: SURPLUS_STATUS.COMPLETED },
    });

    setup();

    expect(
      await screen.findByText('Completed', { ignore: 'dt *' })
    ).toBeVisible();
    expect(screen.getByText('Main Warehouse')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Save draft' })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('updates the completed view when a refresh returns a renamed warehouse', async () => {
    const completed = { ...surplus, status: SURPLUS_STATUS.COMPLETED };
    getSurplusMock.mockResolvedValue({ ok: true, data: completed });
    const { queryClient } = setup();

    expect(await screen.findByText('Main Warehouse')).toBeVisible();
    getSurplusMock.mockResolvedValue({
      ok: true,
      data: {
        ...completed,
        warehouse: { ...completed.warehouse, name: 'Renamed Warehouse' },
      },
    });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    expect(await screen.findByText('Renamed Warehouse')).toBeVisible();
    expect(screen.queryByText('Main Warehouse')).not.toBeInTheDocument();
    expect(screen.getByText('Completed', { ignore: 'dt *' })).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Save draft' })
    ).not.toBeInTheDocument();
  });

  it('switches to the read-only view after the user finalizes the draft', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    updateSurplusMock.mockResolvedValue({
      ok: true,
      data: {
        ...surplus,
        status: SURPLUS_STATUS.COMPLETED,
        version: 2,
      },
    });
    const user = userEvent.setup();
    setup();

    await user.click(
      await screen.findByRole('button', { name: 'Finalize surplus' })
    );
    expect(updateSurplusMock).not.toHaveBeenCalled();
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Finalize surplus' })
      ).getByRole('button', { name: 'Finalize surplus' })
    );

    expect(
      await screen.findByText('Completed', { ignore: 'dt *' })
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Save draft' })
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(
      screen.getByRole('table', { name: 'Surplus entries' })
    ).toBeVisible();
    expect(updateSurplusMock).toHaveBeenCalledWith({
      surplusId: 9,
      expectedVersion: 1,
      status: SURPLUS_STATUS.COMPLETED,
    });
  });

  it('uses the saved response as the baseline and version for subsequent saves', async () => {
    const savedSurplus = { ...surplus, surplusNumber: 'SUR-010', version: 2 };
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    updateSurplusMock
      .mockResolvedValueOnce({ ok: true, data: savedSurplus })
      .mockResolvedValueOnce({
        ok: true,
        data: { ...savedSurplus, comment: 'Note 1', version: 3 },
      });
    const user = userEvent.setup();
    setup();

    const numberInput = await screen.findByRole('textbox', {
      name: 'Surplus number',
    });
    await user.clear(numberInput);
    await user.type(numberInput, ' SUR-010 ');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: 'Surplus number' })
      ).toHaveValue('SUR-010')
    );
    expect(updateSurplusMock).toHaveBeenNthCalledWith(1, {
      surplusId: 9,
      expectedVersion: 1,
      surplusNumber: 'SUR-010',
    });

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('No changes to save.')).toBeVisible();
    expect(updateSurplusMock).toHaveBeenCalledTimes(1);

    await user.type(screen.getByRole('textbox', { name: 'Comment' }), 'Note 1');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() =>
      expect(updateSurplusMock).toHaveBeenNthCalledWith(2, {
        surplusId: 9,
        expectedVersion: 2,
        comment: 'Note 1',
      })
    );
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled()
    );
  });

  it('preserves edits and the current version after a failed save so the user can retry', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    updateSurplusMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not save the surplus.' },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { ...surplus, surplusNumber: 'SUR-010', version: 2 },
      });
    const user = userEvent.setup();
    setup();

    const numberInput = await screen.findByRole('textbox', {
      name: 'Surplus number',
    });
    await user.clear(numberInput);
    await user.type(numberInput, 'SUR-010');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(
      await screen.findByText('Could not save the surplus.')
    ).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Surplus number' })).toHaveValue(
      'SUR-010'
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('Surplus draft saved.')).toBeVisible();
    expect(updateSurplusMock).toHaveBeenCalledTimes(2);
    expect(updateSurplusMock).toHaveBeenNthCalledWith(2, {
      surplusId: 9,
      expectedVersion: 1,
      surplusNumber: 'SUR-010',
    });
  });

  it.each([
    { destination: 'the same surplus', surplusId: 9 },
    { destination: 'another surplus', surplusId: 10 },
  ])('handles successful deletion when the browser is on $destination', async ({
    surplusId,
  }) => {
    window.history.replaceState(null, '', getSurplusDetailRoute(9));
    const response =
      Promise.withResolvers<Awaited<ReturnType<typeof deleteSurplus>>>();
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    deleteSurplusMock.mockReturnValue(response.promise);
    const user = userEvent.setup();
    const { queryClient } = setup();
    const removeQueries = vi.spyOn(queryClient, 'removeQueries');
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');

    await user.click(
      await screen.findByRole('button', { name: 'Actions for SUR-009' })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete surplus' })
    );
    await user.click(
      within(screen.getByRole('dialog', { name: 'Delete surplus' })).getByRole(
        'button',
        { name: 'Delete' }
      )
    );

    await waitFor(() => expect(deleteSurplusMock).toHaveBeenCalledWith(9));
    window.history.replaceState(null, '', getSurplusDetailRoute(surplusId));
    await act(() => response.resolve({ ok: true, data: undefined }));

    expect(await screen.findByText('Surplus was deleted.')).toBeVisible();
    expect(removeQueries).toHaveBeenCalledWith({
      queryKey: surplusesQueryKeys.detail(9),
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: surplusesQueryKeys.list,
    });
    expect(getSurplusMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Loading surplus...')).not.toBeInTheDocument();
    if (surplusId === 9) {
      expect(routerReplaceMock).toHaveBeenCalledExactlyOnceWith(
        clientRoutes.surpluses
      );
    } else {
      expect(routerReplaceMock).not.toHaveBeenCalled();
    }
  });

  it('blocks an already open delete confirmation when the surplus becomes read-only', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'Unsaved comment'
    );
    await user.click(
      screen.getByRole('button', { name: 'Actions for SUR-009' })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete surplus' })
    );
    getSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...surplus, status: SURPLUS_STATUS.COMPLETED, version: 2 },
    });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Surplus finalized' })
      ).getByRole('button', { name: 'Close' })
    );

    const deleteButton = within(
      screen.getByRole('dialog', { name: 'Delete surplus' })
    ).getByRole('button', { name: 'Delete' });
    expect(deleteButton).toBeDisabled();
    await user.click(deleteButton);
    expect(deleteSurplusMock).not.toHaveBeenCalled();
  });

  it('blocks form submission during deletion and allows saving after a failed delete', async () => {
    const response =
      Promise.withResolvers<Awaited<ReturnType<typeof deleteSurplus>>>();
    deleteSurplusMock.mockReturnValue(response.promise);
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    updateSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...surplus, comment: 'Unsaved comment', version: 2 },
    });
    const user = userEvent.setup();
    setup();

    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'Unsaved comment'
    );
    const form = screen.getByRole('form', { name: 'Surplus' });
    await user.click(
      screen.getByRole('button', { name: 'Actions for SUR-009' })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete surplus' })
    );
    const dialog = screen.getByRole('dialog', { name: 'Delete surplus' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(deleteSurplusMock).toHaveBeenCalledWith(9));

    await user.keyboard('{Escape}');
    expect(dialog).toBeVisible();
    await act(() => {
      fireEvent.submit(form);
    });
    expect(updateSurplusMock).not.toHaveBeenCalled();

    await act(() =>
      response.resolve({
        ok: false,
        error: { status: 409, message: 'Surplus delete failed' },
      })
    );
    await waitFor(() =>
      expect(
        within(dialog).getByRole('button', { name: 'Close' })
      ).toBeEnabled()
    );
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Surplus draft saved.')).toBeVisible();
    expect(updateSurplusMock).toHaveBeenCalledExactlyOnceWith({
      surplusId: 9,
      expectedVersion: 1,
      comment: 'Unsaved comment',
    });
  });

  it('retries when the surplus cannot be loaded', async () => {
    getSurplusMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not load surplus.' },
      })
      .mockResolvedValueOnce({ ok: true, data: surplus });
    const user = userEvent.setup();

    setup();

    expect(
      await screen.findByText("We couldn't load this surplus right now.")
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByRole('textbox', { name: 'Surplus number' })
    ).toHaveValue('SUR-009');
    expect(getSurplusMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    403, 404,
  ])('hides the cached surplus when a background refresh returns %i', async (status) => {
    getSurplusMock.mockResolvedValueOnce({ ok: true, data: surplus });
    const { queryClient } = setup();

    expect(
      await screen.findByRole('textbox', { name: 'Surplus number' })
    ).toHaveValue('SUR-009');

    getSurplusMock.mockResolvedValueOnce({
      ok: false,
      error: { status, message: 'Unavailable' },
    });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    expect(
      await screen.findByText("We couldn't load this surplus right now.")
    ).toBeVisible();
    expect(
      screen.queryByRole('textbox', { name: 'Surplus number' })
    ).not.toBeInTheDocument();
  });

  it('refreshes an untouched editor and uses the refreshed baseline for saving', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await screen.findByRole('textbox', { name: 'Surplus number' });
    const refreshedSurplus = {
      ...surplus,
      surplusNumber: 'SUR-REFRESHED',
      warehouse: { ...surplus.warehouse, id: 3, name: 'New warehouse' },
      version: 2,
    };
    getSurplusMock.mockResolvedValue({ ok: true, data: refreshedSurplus });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: 'Surplus number' })
      ).toHaveValue('SUR-REFRESHED')
    );
    expect(screen.getByRole('combobox', { name: 'Warehouse' })).toHaveValue(
      'New warehouse'
    );
    updateSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...refreshedSurplus, comment: 'Note 2', version: 3 },
    });
    await user.type(screen.getByRole('textbox', { name: 'Comment' }), 'Note 2');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(updateSurplusMock).toHaveBeenCalledExactlyOnceWith({
      surplusId: 9,
      expectedVersion: 2,
      comment: 'Note 2',
    });
  });

  it('preserves edits and the original PATCH baseline when a newer surplus arrives', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'UNSAVED-COMMENT'
    );
    getSurplusMock.mockResolvedValue({
      ok: true,
      data: {
        ...surplus,
        surplusNumber: 'SERVER-UPDATE',
        warehouse: { ...surplus.warehouse, id: 3, name: 'New warehouse' },
        version: 2,
      },
    });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    const notice = await screen.findByRole('dialog', {
      name: 'Surplus changed',
    });
    expect(
      within(notice).getByText(/Your unsaved edits are preserved/)
    ).toBeVisible();
    await user.click(
      within(notice).getByRole('button', { name: 'Keep editing' })
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'UNSAVED-COMMENT'
    );
    expect(screen.getByRole('textbox', { name: 'Surplus number' })).toHaveValue(
      'SUR-009'
    );
    updateSurplusMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'This surplus was changed by another user.',
      },
    });
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(updateSurplusMock).toHaveBeenCalledExactlyOnceWith({
      surplusId: 9,
      expectedVersion: 1,
      comment: 'UNSAVED-COMMENT',
    });
    expect(
      await screen.findByText('This surplus was changed by another user.')
    ).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'UNSAVED-COMMENT'
    );
  });

  it('refreshes after a save conflict and retries with the reviewed version', async () => {
    const latest = { ...surplus, surplusNumber: 'SERVER-UPDATE', version: 2 };
    getSurplusMock.mockResolvedValueOnce({ ok: true, data: surplus });
    updateSurplusMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 409, message: 'Surplus was changed by another user.' },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { ...latest, comment: 'My edit', version: 3 },
      });
    const user = userEvent.setup();
    setup();

    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'My edit'
    );
    getSurplusMock.mockResolvedValue({ ok: true, data: latest });
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Surplus changed' })
      ).getByRole('button', { name: 'Review updates' })
    );
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'My edit'
    );
    expect(screen.getByRole('textbox', { name: 'Surplus number' })).toHaveValue(
      'SERVER-UPDATE'
    );
    expect(updateSurplusMock).toHaveBeenCalledExactlyOnceWith({
      surplusId: 9,
      expectedVersion: 1,
      comment: 'My edit',
    });

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Surplus draft saved.')).toBeVisible();
    expect(updateSurplusMock).toHaveBeenNthCalledWith(2, {
      surplusId: 9,
      expectedVersion: 2,
      comment: 'My edit',
    });
  });

  it('announces each newer version in a dismissible dialog and lets the user review it again', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'My edits'
    );
    const latest = { ...surplus, surplusNumber: 'SAVED-NUMBER', version: 2 };
    getSurplusMock.mockResolvedValue({ ok: true, data: latest });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    const notice = await screen.findByRole('dialog', {
      name: 'Surplus changed',
    });
    expect(notice).toHaveAccessibleDescription(
      /A newer version of this surplus is available/
    );
    await user.click(
      within(notice).getByRole('button', { name: 'Keep editing' })
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Comment' }),
      ' continued'
    );
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.queryByText(/A newer version of this surplus is available/)
    ).not.toBeInTheDocument();

    const actions = within(
      screen.getByRole('complementary', { name: 'Surplus creation actions' })
    );
    expect(actions.getByRole('button', { name: 'Save draft' })).toBeEnabled();
    expect(
      actions.getByRole('button', { name: 'Finalize surplus' })
    ).toBeEnabled();
    await user.click(actions.getByRole('button', { name: 'Review updates' }));
    expect(
      screen.getByRole('dialog', { name: 'Review updates' })
    ).toBeVisible();
    expect(
      screen.queryByRole('dialog', { name: 'Surplus changed' })
    ).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Surplus number' })).toHaveValue(
      'SUR-009'
    );

    getSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...latest, version: 3 },
    });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Surplus changed' })
      ).getByRole('button', { name: 'Keep editing' })
    );
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'My edits continued'
    );
    expect(screen.getByRole('textbox', { name: 'Surplus number' })).toHaveValue(
      'SUR-009'
    );
    expect(updateSurplusMock).not.toHaveBeenCalled();
  });

  it('keeps local edits across repeated refreshes and saves against the latest accepted version', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'UNSAVED-COMMENT'
    );
    const refreshedSurplus = {
      ...surplus,
      surplusNumber: 'SERVER-UPDATE',
      version: 2,
    };
    getSurplusMock.mockResolvedValue({ ok: true, data: refreshedSurplus });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Surplus changed' })
      ).getByRole('button', { name: 'Review updates' })
    );
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Surplus number' })).toHaveValue(
      'SERVER-UPDATE'
    );
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'UNSAVED-COMMENT'
    );
    expect(
      screen.queryByRole('button', { name: 'Review updates' })
    ).not.toBeInTheDocument();
    expect(updateSurplusMock).not.toHaveBeenCalled();

    const latestSurplus = {
      ...refreshedSurplus,
      warehouse: {
        ...refreshedSurplus.warehouse,
        id: 3,
        name: 'New warehouse',
      },
      version: 3,
    };
    getSurplusMock.mockResolvedValue({ ok: true, data: latestSurplus });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Surplus changed' })
      ).getByRole('button', { name: 'Review updates' })
    );
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));
    expect(screen.getByRole('combobox', { name: 'Warehouse' })).toHaveValue(
      'New warehouse'
    );
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'UNSAVED-COMMENT'
    );
    updateSurplusMock.mockResolvedValue({
      ok: true,
      data: {
        ...latestSurplus,
        comment: 'UNSAVED-COMMENT',
        version: 4,
      },
    });
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(updateSurplusMock).toHaveBeenCalledExactlyOnceWith({
      surplusId: 9,
      expectedVersion: 3,
      comment: 'UNSAVED-COMMENT',
    });
  });

  it('keeps edits available after dismissing the finalization notice and blocks saving', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'Unsaved comment'
    );
    getSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...surplus, status: SURPLUS_STATUS.COMPLETED, version: 2 },
    });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    const dialog = await screen.findByRole('dialog', {
      name: 'Surplus finalized',
    });
    expect(dialog).toHaveAccessibleDescription(
      'This surplus was finalized elsewhere. Your unsaved edits remain on this page, but can no longer be saved.'
    );
    expect(within(dialog).getAllByRole('button')).toHaveLength(1);
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'Unsaved comment'
    );
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Finalize surplus' })
    ).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    fireEvent.submit(screen.getByRole('form', { name: 'Surplus' }));
    expect(updateSurplusMock).not.toHaveBeenCalled();
  });

  it('blocks an already open finalization confirmation when the surplus becomes read-only', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'Unsaved comment'
    );
    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    getSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...surplus, status: SURPLUS_STATUS.COMPLETED, version: 2 },
    });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Surplus finalized' })
      ).getByRole('button', { name: 'Close' })
    );

    const confirmation = screen.getByRole('dialog', {
      name: 'Finalize surplus',
    });
    const finalize = within(confirmation).getByRole('button', {
      name: 'Finalize surplus',
    });
    expect(finalize).toBeDisabled();
    await user.click(finalize);
    expect(updateSurplusMock).not.toHaveBeenCalled();
  });

  const openConflictingSurplus = async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.click(await screen.findByRole('textbox', { name: 'Comment' }));
    await user.paste('My comment');
    await user.click(screen.getByLabelText('Comment for row 1'));
    await user.paste('My row note');
    await user.clear(screen.getByRole('textbox', { name: 'Surplus number' }));
    await user.paste('MY-NUMBER');
    const latest = {
      ...surplus,
      comment: 'Saved comment',
      surplusNumber: 'SAVED-NUMBER',
      version: 2,
    };
    getSurplusMock.mockResolvedValue({ ok: true, data: latest });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Surplus changed' })
      ).getByRole('button', { name: 'Review updates' })
    );

    const review = within(
      screen.getByRole('dialog', { name: 'Review updates' })
    );
    return { user, review, latest };
  };

  it('keeps local edits on cancel and requires a choice for each conflict after reopening', async () => {
    const { user, review } = await openConflictingSurplus();
    await user.click(review.getByRole('button', { name: 'Apply changes' }));
    expect(
      await review.findAllByText('Choose which value to keep.')
    ).toHaveLength(2);
    await user.click(review.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'My comment'
    );
    await user.click(screen.getByRole('button', { name: 'Review updates' }));
    expect(
      screen.queryByRole('dialog', { name: 'Surplus changed' })
    ).not.toBeInTheDocument();
    const reopened = within(
      screen.getByRole('dialog', { name: 'Review updates' })
    );
    await user.click(
      within(reopened.getByRole('radiogroup', { name: 'Comment' })).getByRole(
        'radio',
        { name: 'Keep my changes: My comment' }
      )
    );
    await user.click(reopened.getByRole('button', { name: 'Apply changes' }));
    expect(
      reopened.getByRole('radiogroup', { name: 'Surplus number' })
    ).toHaveAccessibleDescription('Choose which value to keep.');
    expect(updateSurplusMock).not.toHaveBeenCalled();
  });

  it.each([
    'local',
    'server',
  ] as const)('resolves conflicts using the %s choice while retaining unrelated edits', async (choice) => {
    const { user, review, latest } = await openConflictingSurplus();
    await user.click(
      within(review.getByRole('radiogroup', { name: 'Comment' })).getByRole(
        'radio',
        {
          name:
            choice === 'local'
              ? 'Keep my changes: My comment'
              : 'Use saved value: Saved comment',
        }
      )
    );
    await user.click(
      within(
        review.getByRole('radiogroup', { name: 'Surplus number' })
      ).getByRole('radio', { name: 'Use saved value: SAVED-NUMBER' })
    );
    await user.click(review.getByRole('button', { name: 'Apply changes' }));

    const expectedComment = choice === 'local' ? 'My comment' : 'Saved comment';
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      expectedComment
    );
    expect(screen.getByLabelText('Comment for row 1')).toHaveValue(
      'My row note'
    );
    expect(screen.getByRole('textbox', { name: 'Surplus number' })).toHaveValue(
      'SAVED-NUMBER'
    );
    expect(updateSurplusMock).not.toHaveBeenCalled();
    updateSurplusMock.mockResolvedValue({
      ok: true,
      data: {
        ...latest,
        comment: expectedComment,
        surplusEntries: [
          { ...latest.surplusEntries[0], comment: 'My row note' },
        ],
        version: 3,
      },
    });
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(updateSurplusMock).toHaveBeenCalledExactlyOnceWith({
      surplusId: 9,
      expectedVersion: 2,
      surplusEntries: [
        {
          productVariantId: 11,
          unitOfMeasurementId: 3,
          quantity: 2,
          unitCost: 5,
          comment: 'My row note',
        },
      ],
      ...(choice === 'local' ? { comment: 'My comment' } : {}),
    });
  });

  it('requires reviewing new conflicts when the saved version changes during resolution', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'My comment'
    );
    getSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...surplus, comment: 'Server comment', version: 2 },
    });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Surplus changed' })
      ).getByRole('button', { name: 'Review updates' })
    );
    await user.click(
      screen.getByRole('radio', { name: 'Keep my changes: My comment' })
    );
    expect(screen.getByRole('button', { name: 'Apply changes' })).toBeEnabled();
    getSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...surplus, comment: 'Newer server comment', version: 3 },
    });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    expect(
      await screen.findByRole('radio', {
        name: 'Use saved value: Newer server comment',
      })
    ).toBeVisible();
    expect(
      screen.getByRole('radio', { name: 'Keep my changes: My comment' })
    ).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));
    expect(
      screen.getByRole('radiogroup', { name: 'Comment' })
    ).toHaveAccessibleDescription('Choose which value to keep.');
    await user.click(
      screen.getByRole('radio', { name: 'Keep my changes: My comment' })
    );
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'My comment'
    );
    updateSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...surplus, comment: 'My comment', version: 4 },
    });
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(updateSurplusMock).toHaveBeenCalledExactlyOnceWith({
      surplusId: 9,
      expectedVersion: 3,
      comment: 'My comment',
    });
  });

  it('preserves unsaved edits when a background refresh fails', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'Unsaved comment'
    );
    getSurplusMock.mockResolvedValue({
      ok: false,
      error: { status: 500, message: 'Refresh failed' },
    });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    await user.type(
      screen.getByRole('textbox', { name: 'Comment' }),
      ' after refresh failed'
    );
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'Unsaved comment after refresh failed'
    );
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
  });

  it('keeps the chosen product list and unrelated local edits when both product lists changed', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'My note'
    );
    await user.clear(
      screen.getByRole('textbox', { name: 'Quantity for row 1' })
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Quantity for row 1' }),
      '3'
    );
    const latest = {
      ...surplus,
      surplusEntries: [{ ...surplus.surplusEntries[0], id: 20, unitCost: 6 }],
      version: 2,
    };
    getSurplusMock.mockResolvedValue({ ok: true, data: latest });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Surplus changed' })
      ).getByRole('button', { name: 'Review updates' })
    );
    const products = screen.getByRole('radiogroup', {
      name: 'Surplus products',
    });
    expect(products).toHaveAccessibleDescription(
      'Choose one complete product list. Products from the other list will not be included.'
    );
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));
    expect(products).toHaveAccessibleDescription('Choose which value to keep.');
    await user.click(
      within(products).getByRole('radio', {
        name: 'Your product list (1 row)',
      })
    );
    expect(products).toHaveAccessibleDescription(
      'Choose one complete product list. Products from the other list will not be included.'
    );
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));

    expect(
      screen.getByRole('textbox', { name: 'Quantity for row 1' })
    ).toHaveValue('3');
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'My note'
    );
    updateSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...latest, version: 3 },
    });
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(updateSurplusMock).toHaveBeenCalledExactlyOnceWith({
      surplusId: 9,
      expectedVersion: 2,
      comment: 'My note',
      surplusEntries: [
        {
          productVariantId: 11,
          unitOfMeasurementId: 3,
          quantity: 3,
          unitCost: 5,
          comment: null,
        },
      ],
    });
  });

  it('prevents editing and deletion until saving and its workflow finish', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const response =
      Promise.withResolvers<Awaited<ReturnType<typeof updateSurplus>>>();
    const invalidation = Promise.withResolvers<void>();
    updateSurplusMock.mockReturnValue(response.promise);
    const user = userEvent.setup();
    const { queryClient } = setup();
    vi.spyOn(queryClient, 'invalidateQueries').mockReturnValue(
      invalidation.promise
    );
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'Note 1'
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(updateSurplusMock).toHaveBeenCalled());

    const surplusActions = screen.getByRole('button', {
      name: 'Actions for SUR-009',
    });
    expect(surplusActions).toBeDisabled();
    for (const input of [
      ...screen.getAllByRole('textbox'),
      ...screen.getAllByRole('combobox'),
    ]) {
      expect(input).toBeDisabled();
    }
    expect(
      screen.getByRole('button', { name: '+ Add another product' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Actions for Rice' })
    ).toBeDisabled();
    await user.type(
      screen.getByRole('textbox', { name: 'Comment' }),
      'Entered during save'
    );
    await user.click(screen.getByRole('checkbox', { name: 'Select Rice' }));
    expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toHaveValue('Rice');

    await act(() =>
      response.resolve({
        ok: true,
        data: { ...surplus, comment: 'Note 1', version: 2 },
      })
    );
    expect(screen.getByRole('textbox', { name: 'Comment' })).toBeDisabled();
    expect(surplusActions).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'Note 1'
    );
    await act(() => invalidation.resolve());

    expect(surplusActions).toBeEnabled();
    expect(screen.getByRole('textbox', { name: 'Comment' })).toBeEnabled();
    await user.type(
      screen.getByRole('textbox', { name: 'Comment' }),
      ' Entered after save'
    );
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'Note 1 Entered after save'
    );
  });

  it('preserves added product rows when a newer surplus arrives', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.click(
      await screen.findByRole('button', { name: '+ Add another product' })
    );
    getSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...surplus, surplusNumber: 'SERVER-UPDATE', version: 2 },
    });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Surplus changed' })
      ).getByRole('button', { name: 'Review updates' })
    );
    await user.click(screen.getByRole('button', { name: 'Apply changes' }));
    expect(
      screen.getByRole('combobox', { name: 'Product for row 2' })
    ).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Surplus number' })).toHaveValue(
      'SERVER-UPDATE'
    );
  });

  it('keeps unsaved rows after the latest saved rows across repeated refreshes', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.click(
      await screen.findByRole('button', { name: '+ Add another product' })
    );
    await user.type(screen.getByLabelText('Quantity for row 2'), '7');
    await user.click(screen.getByLabelText('Comment for row 2'));
    await user.paste('My unfinished row');
    const latest = {
      ...surplus,
      surplusEntries: [
        { ...surplus.surplusEntries[0], id: 20, quantity: 4 },
        {
          ...surplus.surplusEntries[0],
          id: 21,
          productVariant: {
            sku: '',
            barcode: '',
            id: 12,
            name: 'Beans',
          },
          quantity: 6,
        },
      ],
      version: 2,
    };
    getSurplusMock.mockResolvedValue({ ok: true, data: latest });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Surplus changed' })
      ).getByRole('button', { name: 'Review updates' })
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Apply changes',
      })
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Product for row 1')).toHaveValue('Rice');
    expect(screen.getByLabelText('Quantity for row 1')).toHaveValue('4');
    expect(screen.getByLabelText('Product for row 2')).toHaveValue('Beans');
    expect(screen.getByLabelText('Quantity for row 2')).toHaveValue('6');
    expect(screen.getByLabelText('Quantity for row 3')).toHaveValue('7');
    expect(screen.getByLabelText('Comment for row 3')).toHaveValue(
      'My unfinished row'
    );

    getSurplusMock.mockResolvedValue({
      ok: true,
      data: {
        ...latest,
        surplusEntries: [{ ...latest.surplusEntries[1], id: 30, quantity: 8 }],
        version: 3,
      },
    });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Surplus changed' })
      ).getByRole('button', { name: 'Review updates' })
    );
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Apply changes',
      })
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Product for row 1')).toHaveValue('Beans');
    expect(screen.getByLabelText('Quantity for row 1')).toHaveValue('8');
    expect(screen.getByLabelText('Quantity for row 2')).toHaveValue('7');
    expect(screen.getByLabelText('Comment for row 2')).toHaveValue(
      'My unfinished row'
    );
    expect(
      screen.queryByLabelText('Product for row 3')
    ).not.toBeInTheDocument();
    expect(updateSurplusMock).not.toHaveBeenCalled();
  });

  it('shows a surplus completed elsewhere as read-only when there are no local edits', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const { queryClient } = setup();
    await screen.findByRole('textbox', { name: 'Surplus number' });
    getSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...surplus, status: SURPLUS_STATUS.COMPLETED, version: 2 },
    });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    expect(
      await screen.findByText('Completed', { ignore: 'dt *' })
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Save draft' })
    ).not.toBeInTheDocument();
  });

  it('keeps a newer server version when an earlier save response arrives afterwards', async () => {
    getSurplusMock.mockResolvedValue({ ok: true, data: surplus });
    const response =
      Promise.withResolvers<Awaited<ReturnType<typeof updateSurplus>>>();
    updateSurplusMock.mockReturnValue(response.promise);
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'Note 1'
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(updateSurplusMock).toHaveBeenCalled());
    const savedSurplus = {
      ...surplus,
      comment: 'Note 1',
      version: 2,
    };
    const latestSurplus = {
      ...savedSurplus,
      surplusNumber: 'LATEST',
      version: 3,
    };
    getSurplusMock.mockResolvedValue({ ok: true, data: latestSurplus });
    await act(() =>
      queryClient.invalidateQueries({ queryKey: surplusesQueryKeys.detail(9) })
    );

    await act(() => response.resolve({ ok: true, data: savedSurplus }));

    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: 'Surplus number' })
      ).toHaveValue('LATEST')
    );
    updateSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...latestSurplus, comment: 'Note 1 next edit', version: 4 },
    });
    await user.type(
      screen.getByRole('textbox', { name: 'Comment' }),
      ' next edit'
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(updateSurplusMock).toHaveBeenLastCalledWith({
      surplusId: 9,
      expectedVersion: 3,
      comment: 'Note 1 next edit',
    });
  });

  it('ignores an in-flight detail fetch that resolves with an older version after saving', async () => {
    getSurplusMock.mockResolvedValueOnce({ ok: true, data: surplus });
    const staleRefresh =
      Promise.withResolvers<Awaited<ReturnType<typeof getSurplus>>>();
    getSurplusMock.mockReturnValueOnce(staleRefresh.promise);
    updateSurplusMock.mockResolvedValueOnce({
      ok: true,
      data: { ...surplus, status: SURPLUS_STATUS.COMPLETED, version: 2 },
    });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await screen.findByRole('textbox', { name: 'Surplus number' });

    await act(async () => {
      void queryClient.invalidateQueries({
        queryKey: surplusesQueryKeys.detail(9),
      });
    });

    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Finalize surplus' })
      ).getByRole('button', { name: 'Finalize surplus' })
    );
    expect(
      await screen.findByText('Completed', { ignore: 'dt *' })
    ).toBeVisible();

    await act(async () => {
      staleRefresh.resolve({ ok: true, data: surplus });
      await staleRefresh.promise;
    });

    expect(
      queryClient.getQueryData<SurplusDetails>(surplusesQueryKeys.detail(9))
    ).toMatchObject({
      status: SURPLUS_STATUS.COMPLETED,
      version: 2,
    });
  });
});
