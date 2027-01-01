import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rejectTransfer } from '@/lib/client/api/transfers';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { RejectTransferDialog } from './RejectTransferDialog';
import type { RejectTransferDialogProps } from './types';

vi.mock('@/lib/client/api/transfers', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/transfers')>(
    '@/lib/client/api/transfers'
  )),
  rejectTransfer: vi.fn(),
}));

const rejectTransferMock = vi.mocked(rejectTransfer);

const { setup } = prepareStoreSetup<RejectTransferDialogProps>({
  component: RejectTransferDialog,
  props: {
    transfer: {
      id: 5,
      transferNumber: 'Weekend restock',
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
    },
    onRejected: vi.fn(),
    onOpenChange: vi.fn(),
    open: true,
  },
});

const getDialog = () =>
  within(
    screen.getByRole('dialog', { name: 'Reject transfer Weekend restock?' })
  );

describe('RejectTransferDialog', () => {
  beforeEach(() => {
    rejectTransferMock.mockReset();
  });

  it('explains what happens to the products', () => {
    setup();

    expect(
      screen.getByRole('dialog', { name: 'Reject transfer Weekend restock?' })
    ).toHaveAccessibleDescription(
      "The products won't be added to East Warehouse and will stay out of Main Warehouse stock until they are received back there. This can't be undone."
    );
  });

  it('rejects without a reason or comment and blocks dismissal while submitting', async () => {
    rejectTransferMock.mockReturnValue(new Promise(() => undefined));
    const user = userEvent.setup();
    const { onOpenChange } = setup({ onOpenChange: vi.fn() });

    await user.type(
      getDialog().getByRole('textbox', { name: 'Comment' }),
      'Boxes are wet'
    );
    await user.click(
      getDialog().getByRole('button', { name: 'Reject transfer' })
    );

    expect(rejectTransferMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
      rejectionComment: 'Boxes are wet',
    });
    expect(
      await getDialog().findByRole('button', { name: 'Rejecting...' })
    ).toBeDisabled();
    expect(getDialog().getByRole('button', { name: 'Cancel' })).toBeDisabled();

    await user.keyboard('{Escape}');

    expect(onOpenChange).not.toHaveBeenCalled();
    expect(getDialog().getByRole('textbox', { name: 'Comment' })).toHaveValue(
      'Boxes are wet'
    );
  });

  it('allows clearing a selected reason before submitting', async () => {
    rejectTransferMock.mockReturnValue(new Promise(() => undefined));
    const user = userEvent.setup();
    setup();

    await user.click(getDialog().getByRole('combobox', { name: 'Reason' }));
    await user.click(
      await screen.findByRole('option', { name: 'Damaged products' })
    );
    await user.click(getDialog().getByRole('combobox', { name: 'Reason' }));
    await user.click(await screen.findByRole('option', { name: 'No reason' }));
    await user.click(
      getDialog().getByRole('button', { name: 'Reject transfer' })
    );

    expect(rejectTransferMock).toHaveBeenCalledExactlyOnceWith({
      transferId: 5,
    });
  });

  it('keeps the dialog and entered values after a failed request and reports conflicts', async () => {
    rejectTransferMock.mockResolvedValue({
      ok: false,
      error: { status: 409, message: 'Transfer was already received.' },
    });
    const user = userEvent.setup();
    const { onRejected, onConflict, onOpenChange } = setup({
      onRejected: vi.fn(),
      onConflict: vi.fn(),
      onOpenChange: vi.fn(),
    });

    await user.type(
      getDialog().getByRole('textbox', { name: 'Comment' }),
      'Boxes are wet'
    );
    await user.click(
      getDialog().getByRole('button', { name: 'Reject transfer' })
    );

    expect(
      await screen.findByText('Transfer was already received.')
    ).toBeVisible();
    await waitFor(() =>
      expect(getDialog().getByRole('textbox', { name: 'Comment' })).toHaveValue(
        'Boxes are wet'
      )
    );
    expect(onConflict).toHaveBeenCalledTimes(1);
    expect(onRejected).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('binds mounted field VALIDATION_ERROR inline without a redundant toast', async () => {
    rejectTransferMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          rejectionComment: { code: 'REJECTION_COMMENT_TOO_LONG' },
        },
      },
    });
    const user = userEvent.setup();
    setup({ onRejected: vi.fn(), onOpenChange: vi.fn() });

    await user.click(
      getDialog().getByRole('button', { name: 'Reject transfer' })
    );

    const commentField = getDialog().getByRole('textbox', { name: 'Comment' });
    expect(
      await getDialog().findByText('This field needs attention.')
    ).toBeVisible();
    expect(commentField).toHaveAccessibleDescription(
      'This field needs attention.'
    );
    expect(screen.queryByText('Bad Request')).not.toBeInTheDocument();
  });

  it('promotes unmounted field VALIDATION_ERROR to a form-level toast', async () => {
    rejectTransferMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          transferId: { code: 'TRANSFER_ID_INVALID' },
        },
      },
    });
    const user = userEvent.setup();
    setup({ onRejected: vi.fn(), onOpenChange: vi.fn() });

    await user.click(
      getDialog().getByRole('button', { name: 'Reject transfer' })
    );

    expect(
      await screen.findByText('Please review your input and try again.')
    ).toBeVisible();
  });
});
