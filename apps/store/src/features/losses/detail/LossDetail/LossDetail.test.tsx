import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { deleteLoss, getLoss, updateLoss } from '@/lib/client/api/losses';
import { clientRoutes } from '@/lib/client/routes';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { lossesQueryKeys } from '@/lib/query/losses/lossesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { LossDetail } from './LossDetail';

const routerReplaceMock = vi.fn();

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  useRouter: () => ({
    replace: routerReplaceMock,
  }),
}));

vi.mock('@/lib/client/api/losses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/losses')>(
    '@/lib/client/api/losses'
  )),
  getLoss: vi.fn(),
  updateLoss: vi.fn(),
  deleteLoss: vi.fn(),
}));

const getLossMock = vi.mocked(getLoss);
const updateLossMock = vi.mocked(updateLoss);
const deleteLossMock = vi.mocked(deleteLoss);

const { setup } = prepareStoreSetup({
  component: LossDetail,
  props: {
    lossId: '9',
  },
});

const loss = {
  comment: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouse: { id: 2, name: 'Main Warehouse', status: 'ACTIVE' },
  status: LOSS_STATUS.DRAFT,
  lossNumber: 'LOS-009',
  warehouseTransfer: null,
  type: 'MANUAL',

  totalPrice: 0,
  lossEntries: [],
  version: 1,
} satisfies LossDetails;

describe('LossDetail', () => {
  beforeEach(() => {
    getLossMock.mockReset();
    updateLossMock.mockReset();
    deleteLossMock.mockReset();
    routerReplaceMock.mockReset();
  });

  it('shows a loading state while the loss is requested', () => {
    getLossMock.mockReturnValue(new Promise(() => {}));

    setup();

    expect(screen.getByText('Loading loss...')).toBeVisible();
  });

  it('displays the loaded loss', async () => {
    getLossMock.mockResolvedValue({ ok: true, data: loss });

    setup();

    expect(
      await screen.findByRole('heading', { name: 'LOS-009' })
    ).toBeVisible();
    expect(screen.getByText('Draft')).toBeVisible();
    expect(screen.getByRole('combobox', { name: /Warehouse/ })).toHaveValue(
      'Main Warehouse'
    );
    expect(getLossMock).toHaveBeenCalledWith('9');
  });

  it('retries when the loss cannot be loaded', async () => {
    getLossMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not load loss.' },
      })
      .mockResolvedValueOnce({ ok: true, data: loss });
    const user = userEvent.setup();

    setup();

    expect(
      await screen.findByText("We couldn't load this loss right now.")
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByRole('heading', { name: 'LOS-009' })
    ).toBeVisible();
    expect(getLossMock).toHaveBeenCalledTimes(2);
  });

  it('preserves edits and the original PATCH baseline when a newer loss arrives', async () => {
    getLossMock.mockResolvedValue({ ok: true, data: loss });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'UNSAVED-COMMENT'
    );
    getLossMock.mockResolvedValue({
      ok: true,
      data: { ...loss, lossNumber: 'SERVER-UPDATE', version: 2 },
    });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: lossesQueryKeys.detail(9) })
    );

    const notice = await screen.findByRole('dialog', { name: 'Loss changed' });
    expect(notice).toHaveAccessibleDescription(
      /A newer version of this loss is available/
    );
    await user.click(
      within(notice).getByRole('button', { name: 'Keep editing' })
    );
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'UNSAVED-COMMENT'
    );
    expect(screen.getByRole('textbox', { name: /Loss number/ })).toHaveValue(
      'LOS-009'
    );
    expect(
      screen.getByRole('button', { name: 'Review updates' })
    ).toBeVisible();

    updateLossMock.mockResolvedValue({
      ok: false,
      error: { status: 409, message: 'Loss was modified by another request.' },
    });
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(updateLossMock).toHaveBeenCalledExactlyOnceWith({
      lossId: 9,
      expectedVersion: 1,
      comment: 'UNSAVED-COMMENT',
    });
    expect(
      await screen.findByText('Loss was modified by another request.')
    ).toBeVisible();
  });

  it('refreshes an untouched editor and saves against the refreshed version', async () => {
    getLossMock.mockResolvedValue({ ok: true, data: loss });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await screen.findByRole('textbox', { name: /Loss number/ });
    getLossMock.mockResolvedValue({
      ok: true,
      data: { ...loss, lossNumber: 'LOS-010', version: 2 },
    });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: lossesQueryKeys.detail(9) })
    );

    expect(
      await screen.findByRole('heading', { name: 'LOS-010' })
    ).toBeVisible();
    expect(screen.getByRole('textbox', { name: /Loss number/ })).toHaveValue(
      'LOS-010'
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    updateLossMock.mockResolvedValue({
      ok: true,
      data: { ...loss, lossNumber: 'LOS-010', comment: 'Note', version: 3 },
    });
    await user.type(screen.getByRole('textbox', { name: 'Comment' }), 'Note');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(updateLossMock).toHaveBeenCalledExactlyOnceWith({
      lossId: 9,
      expectedVersion: 2,
      comment: 'Note',
    });
  });

  it('keeps edits read-only after the loss is finalized elsewhere', async () => {
    getLossMock.mockResolvedValue({ ok: true, data: loss });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'Unsaved comment'
    );
    getLossMock.mockResolvedValue({
      ok: true,
      data: { ...loss, status: LOSS_STATUS.COMPLETED, version: 2 },
    });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: lossesQueryKeys.detail(9) })
    );

    const dialog = await screen.findByRole('dialog', {
      name: 'Loss finalized',
    });
    expect(dialog).toHaveAccessibleDescription(
      'This loss was finalized elsewhere. Your unsaved edits remain on this page, but can no longer be saved.'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('note')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'Unsaved comment'
    );
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Finalize loss' })
    ).toBeDisabled();
    fireEvent.submit(screen.getByRole('form', { name: 'Loss' }));
    expect(updateLossMock).not.toHaveBeenCalled();
  });

  it('deletes the draft and replaces its detail route with the loss list', async () => {
    getLossMock.mockResolvedValue({ ok: true, data: loss });
    deleteLossMock.mockResolvedValue({ ok: true, data: undefined });
    const user = userEvent.setup();
    setup();

    await user.click(
      await screen.findByRole('button', { name: 'Actions for LOS-009' })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete loss' })
    );
    await user.click(
      within(screen.getByRole('dialog', { name: 'Delete loss' })).getByRole(
        'button',
        { name: 'Delete' }
      )
    );

    expect(deleteLossMock).toHaveBeenCalledWith(9);
    await waitFor(() =>
      expect(routerReplaceMock).toHaveBeenCalledWith(clientRoutes.losses)
    );
  });

  it('blocks saving during deletion and re-enables it after a failed delete is dismissed', async () => {
    const response =
      Promise.withResolvers<Awaited<ReturnType<typeof deleteLoss>>>();
    deleteLossMock.mockReturnValue(response.promise);
    getLossMock.mockResolvedValue({ ok: true, data: loss });
    updateLossMock.mockResolvedValue({
      ok: true,
      data: { ...loss, comment: 'Unsaved comment', version: 2 },
    });
    const user = userEvent.setup();
    setup();

    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'Unsaved comment'
    );
    const form = screen.getByRole('form', { name: 'Loss' });
    await user.click(
      screen.getByRole('button', { name: 'Actions for LOS-009' })
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Delete loss' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete loss' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(
      await within(dialog).findByRole('button', { name: 'Deleting...' })
    ).toBeDisabled();

    await user.keyboard('{Escape}');
    expect(dialog).toBeVisible();
    await act(() => {
      fireEvent.submit(form);
    });
    expect(updateLossMock).not.toHaveBeenCalled();

    await act(() =>
      response.resolve({
        ok: false,
        error: { status: 500, message: 'Could not delete the loss.' },
      })
    );
    const close = within(dialog).getByRole('button', { name: 'Close' });
    await waitFor(() => expect(close).toBeEnabled());
    await user.click(close);
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Loss draft saved.')).toBeVisible();
    expect(updateLossMock).toHaveBeenCalledTimes(1);
  });

  it('blocks an already open delete confirmation when the loss becomes read-only', async () => {
    getLossMock.mockResolvedValue({ ok: true, data: loss });
    const user = userEvent.setup();
    const { queryClient } = setup();
    await user.type(
      await screen.findByRole('textbox', { name: 'Comment' }),
      'Unsaved comment'
    );
    await user.click(
      screen.getByRole('button', { name: 'Actions for LOS-009' })
    );
    await user.click(
      await screen.findByRole('menuitem', { name: 'Delete loss' })
    );
    getLossMock.mockResolvedValue({
      ok: true,
      data: { ...loss, status: LOSS_STATUS.COMPLETED, version: 2 },
    });

    await act(() =>
      queryClient.invalidateQueries({ queryKey: lossesQueryKeys.detail(9) })
    );
    await user.click(
      within(
        await screen.findByRole('dialog', { name: 'Loss finalized' })
      ).getByRole('button', { name: 'Close' })
    );

    const deleteButton = within(
      screen.getByRole('dialog', { name: 'Delete loss' })
    ).getByRole('button', { name: 'Delete' });
    expect(deleteButton).toBeDisabled();
    await user.click(deleteButton);
    expect(deleteLossMock).not.toHaveBeenCalled();
  });

  it.each([403, 404])(
    'hides the cached loss when a background refresh returns %i',
    async (status) => {
      getLossMock.mockResolvedValueOnce({ ok: true, data: loss });
      const { queryClient } = setup();

      expect(
        await screen.findByRole('heading', { name: 'LOS-009' })
      ).toBeVisible();

      getLossMock.mockResolvedValueOnce({
        ok: false,
        error: { status, message: 'Unavailable' },
      });

      await act(() =>
        queryClient.invalidateQueries({ queryKey: lossesQueryKeys.detail(9) })
      );

      expect(await screen.findByRole('button', { name: 'Retry' })).toBeVisible();
      expect(
        screen.queryByRole('heading', { name: 'LOS-009' })
      ).not.toBeInTheDocument();
    }
  );
});
