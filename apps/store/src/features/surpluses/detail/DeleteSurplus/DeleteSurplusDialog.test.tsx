import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { deleteSurplus } from '@/lib/client/api/surpluses';
import { surplusesQueryKeys } from '@/lib/query/surpluses/surplusesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { DeleteSurplusDialog } from './DeleteSurplusDialog';
import type { DeleteSurplusDialogProps } from './types';

vi.mock('@/lib/client/api/surpluses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/surpluses')>(
    '@/lib/client/api/surpluses'
  )),
  deleteSurplus: vi.fn(),
}));

const deleteSurplusMock = vi.mocked(deleteSurplus);

const { setup } = prepareStoreSetup<DeleteSurplusDialogProps>({
  component: DeleteSurplusDialog,
  props: {
    surplus: { id: 5, surplusNumber: 'SUR-005' },
    onDeleted: vi.fn(),
    onOpenChange: vi.fn(),
    open: true,
  },
});

describe('DeleteSurplusDialog', () => {
  beforeEach(() => {
    deleteSurplusMock.mockReset();
  });

  it('renders a confirmation dialog with the surplus number', () => {
    setup();

    const dialog = screen.getByRole('dialog', { name: 'Delete surplus' });

    expect(dialog).toBeVisible();
    expect(dialog).toHaveTextContent(
      'Are you sure you want to delete the "SUR-005" surplus?'
    );
  });

  it('falls back to a generic message when the surplus has no number', () => {
    setup({ surplus: { id: 5, surplusNumber: '' } });

    expect(
      screen.getByRole('dialog', { name: 'Delete surplus' })
    ).toHaveTextContent('Are you sure you want to delete this surplus?');
  });

  it('deletes the surplus, updates queries, and closes the dialog', async () => {
    const user = userEvent.setup();
    deleteSurplusMock.mockResolvedValue({ ok: true, data: undefined });
    const { onDeleted, onOpenChange, queryClient } = setup();
    const invalidation = Promise.withResolvers<void>();
    const invalidateQueriesSpy = vi
      .spyOn(queryClient, 'invalidateQueries')
      .mockReturnValue(invalidation.promise);
    const removeQueriesSpy = vi.spyOn(queryClient, 'removeQueries');

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(deleteSurplusMock).toHaveBeenCalledWith(5);
    await waitFor(() => {
      expect(removeQueriesSpy).toHaveBeenCalledWith({
        queryKey: surplusesQueryKeys.detail(5),
      });
      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: surplusesQueryKeys.list,
      });
    });
    expect(onDeleted).toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    await act(() => invalidation.resolve());
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('prevents another deletion while the request is in flight', async () => {
    let resolveDelete:
      | ((value: Awaited<ReturnType<typeof deleteSurplus>>) => void)
      | undefined;

    deleteSurplusMock.mockReturnValue(
      new Promise((resolve) => {
        resolveDelete = resolve;
      })
    );
    const user = userEvent.setup();

    setup();

    const deleteButton = screen.getByRole('button', { name: 'Delete' });

    await user.click(deleteButton);

    expect(deleteButton).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Deleting...' })).toBeVisible();

    resolveDelete?.({ ok: true, data: undefined });

    await screen.findByRole('button', { name: 'Delete' });
  });

  it('disables deletion when disabled', async () => {
    const user = userEvent.setup();
    setup({ disabled: true });

    const deleteButton = screen.getByRole('button', { name: 'Delete' });

    expect(deleteButton).toBeDisabled();
    await user.click(deleteButton);
    expect(deleteSurplusMock).not.toHaveBeenCalled();
  });

  it('shows a toast and stays open when deletion fails', async () => {
    const user = userEvent.setup();
    deleteSurplusMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        message: 'Surplus delete failed',
      },
    });
    setup();

    await user.click(screen.getByRole('button', { name: 'Delete' }));

    expect(
      await screen.findByRole('dialog', { name: 'Surplus delete failed' })
    ).toBeVisible();
    expect(
      screen.getByRole('dialog', { name: 'Delete surplus' })
    ).toBeVisible();
  });
});
