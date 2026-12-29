import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { deleteLoss } from '@/lib/client/api/losses';
import { lossesQueryKeys } from '@/lib/query/losses/lossesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { DeleteLossDialog } from './DeleteLossDialog';
import type { DeleteLossDialogProps } from './types';

vi.mock('@/lib/client/api/losses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/losses')>(
    '@/lib/client/api/losses'
  )),
  deleteLoss: vi.fn(),
}));

const deleteLossMock = vi.mocked(deleteLoss);

const { setup } = prepareStoreSetup<DeleteLossDialogProps>({
  component: DeleteLossDialog,
  props: {
    loss: { id: 5, lossNumber: 'LOS-005' },
    onDeleted: vi.fn(),
    onOpenChange: vi.fn(),
    open: true,
  },
});

describe('DeleteLossDialog', () => {
  beforeEach(() => {
    deleteLossMock.mockReset();
  });

  it('renders a confirmation dialog with the loss number', () => {
    setup();

    const dialog = screen.getByRole('dialog', { name: 'Delete loss' });

    expect(dialog).toBeVisible();
    expect(dialog).toHaveTextContent(
      'Are you sure you want to delete the "LOS-005" loss?'
    );
  });

  it('falls back to a generic message when the loss has no number', () => {
    setup({ loss: { id: 5, lossNumber: '' } });

    expect(
      screen.getByRole('dialog', { name: 'Delete loss' })
    ).toHaveTextContent('Are you sure you want to delete this loss?');
  });

  it('deletes the loss, updates queries, and closes the dialog', async () => {
    const user = userEvent.setup();
    deleteLossMock.mockResolvedValue({ ok: true, data: undefined });
    const { onDeleted, onOpenChange, queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const removeQueriesSpy = vi.spyOn(queryClient, 'removeQueries');

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(deleteLossMock).toHaveBeenCalledWith(5);
    await waitFor(() => {
      expect(removeQueriesSpy).toHaveBeenCalledWith({
        queryKey: lossesQueryKeys.detail(5),
      });
      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: lossesQueryKeys.list,
      });
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onDeleted).toHaveBeenCalled();
  });

  it('blocks dismissal and another deletion while the request is in flight', async () => {
    let resolveDelete:
      | ((value: Awaited<ReturnType<typeof deleteLoss>>) => void)
      | undefined;

    deleteLossMock.mockReturnValue(
      new Promise((resolve) => {
        resolveDelete = resolve;
      })
    );
    const user = userEvent.setup();

    const { onOpenChange } = setup({ onOpenChange: vi.fn() });

    const deleteButton = screen.getByRole('button', { name: 'Delete' });

    await user.click(deleteButton);

    expect(deleteButton).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Deleting...' })).toBeVisible();

    await user.keyboard('{Escape}');
    for (const backdrop of screen.getAllByRole('presentation', {
      hidden: true,
    })) {
      await user.click(backdrop);
    }
    expect(onOpenChange).not.toHaveBeenCalled();

    resolveDelete?.({ ok: true, data: undefined });

    await screen.findByRole('button', { name: 'Delete' });
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
  });

  it('disables deletion when disabled', async () => {
    const user = userEvent.setup();
    setup({ disabled: true });

    const deleteButton = screen.getByRole('button', { name: 'Delete' });

    expect(deleteButton).toBeDisabled();
    await user.click(deleteButton);
    expect(deleteLossMock).not.toHaveBeenCalled();
  });

  it('shows a toast and stays open when deletion fails', async () => {
    const user = userEvent.setup();
    deleteLossMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Loss delete failed',
      },
    });
    setup();

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(
      await screen.findByRole('dialog', { name: 'Loss delete failed' })
    ).toBeVisible();
    expect(screen.getByRole('dialog', { name: 'Delete loss' })).toBeVisible();
  });
});
