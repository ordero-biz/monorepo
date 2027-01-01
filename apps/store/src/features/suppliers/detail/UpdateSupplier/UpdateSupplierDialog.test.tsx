import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { updateSupplier } from '@/lib/client/api/suppliers';
import { SUPPLIER_STATUS } from '@/lib/domain/suppliers/constants';
import type { Supplier } from '@/lib/domain/suppliers/types';
import { suppliersQueryKeys } from '@/lib/query/suppliers/suppliersQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { UpdateSupplierDialog } from './UpdateSupplierDialog';

const onOpenChangeMock = vi.fn();

vi.mock('@/lib/client/api/suppliers', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/suppliers')>(
    '@/lib/client/api/suppliers'
  )),
  updateSupplier: vi.fn(),
}));

const updateSupplierMock = vi.mocked(updateSupplier);

const supplier: Supplier = {
  id: 1,
  name: 'Fresh Farms',
  status: SUPPLIER_STATUS.DRAFT,
  email: 'orders@fresh.example',
  phone: '+1 555 0100',
  address: '123 Market St',
  comment: 'Preferred produce supplier',
};

const { setup } = prepareStoreSetup({
  component: UpdateSupplierDialog,
  props: {
    onOpenChange: onOpenChangeMock,
    open: true,
    supplier,
  },
});

describe('UpdateSupplierDialog', () => {
  beforeEach(() => {
    onOpenChangeMock.mockClear();
    updateSupplierMock.mockReset();
  });

  it('opens with the current supplier values', () => {
    setup();

    const dialog = screen.getByRole('dialog', { name: 'Edit supplier' });

    expect(within(dialog).getByRole('textbox', { name: 'Name' })).toHaveValue(
      'Fresh Farms'
    );
    expect(within(dialog).getByRole('textbox', { name: 'Email' })).toHaveValue(
      'orders@fresh.example'
    );
    expect(within(dialog).getByRole('textbox', { name: 'Phone' })).toHaveValue(
      '+1 555 0100'
    );
    expect(
      within(dialog).getByRole('textbox', { name: 'Address' })
    ).toHaveValue('123 Market St');
    expect(
      within(dialog).getByRole('textbox', { name: 'Comment' })
    ).toHaveValue('Preferred produce supplier');
    expect(
      within(dialog).queryByRole('radiogroup', { name: 'Supplier status' })
    ).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('note')).not.toBeInTheDocument();
  });

  it('treats nullable contact details as empty optional values', () => {
    setup({
      supplier: {
        ...supplier,
        email: null,
        phone: null,
        address: null,
        comment: null,
      },
    });

    const dialog = screen.getByRole('dialog', { name: 'Edit supplier' });

    expect(within(dialog).getByRole('textbox', { name: 'Email' })).toHaveValue(
      ''
    );
    expect(
      within(dialog).queryByText(
        'Invalid input: expected string, received null'
      )
    ).not.toBeInTheDocument();
  });

  it('hides the name field for an active supplier', () => {
    setup({
      supplier: {
        ...supplier,
        status: SUPPLIER_STATUS.ACTIVE,
      },
    });

    const dialog = screen.getByRole('dialog', { name: 'Edit supplier' });

    expect(
      within(dialog).queryByRole('textbox', { name: 'Name' })
    ).not.toBeInTheDocument();
    expect(within(dialog).getByRole('note')).toHaveTextContent(
      'Active supplier. The name can no longer be changed, but you can still update contact details and comments.'
    );
    expect(
      within(dialog).getByRole('textbox', { name: 'Email' })
    ).toBeVisible();
  });

  it('submits updated values, closes, invalidates caches, and reports success', async () => {
    updateSupplierMock.mockResolvedValue({
      ok: true,
      data: {
        id: 1,
        name: 'Fresh Farms Updated',
        status: SUPPLIER_STATUS.DRAFT,
        email: 'orders@fresh.example',
        phone: '+1 555 0100',
        address: '123 Market St',
        comment: 'Preferred produce supplier',
      },
    });
    const user = userEvent.setup();
    const { onOpenChange, queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const dialog = screen.getByRole('dialog', { name: 'Edit supplier' });
    const nameField = within(dialog).getByRole('textbox', { name: 'Name' });

    await user.clear(nameField);
    await user.type(nameField, ' Fresh Farms Updated ');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(updateSupplierMock).toHaveBeenCalledWith({
      supplierId: 1,
      name: 'Fresh Farms Updated',
    });
    await waitFor(() =>
      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: suppliersQueryKeys.list,
      })
    );
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: suppliersQueryKeys.detail(1),
    });
    expect(
      await screen.findByRole('dialog', {
        name: 'Supplier Fresh Farms Updated was updated',
      })
    ).toBeVisible();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('shows backend errors without a redundant toast and keeps the dialog open when submit fails', async () => {
    updateSupplierMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: 'SUPPLIER_NAME_ALREADY_EXISTS',
        message: 'Supplier with this name already exists.',
        details: {
          name: 'Fresh Farms Updated',
        },
      },
    });
    const user = userEvent.setup();
    const { onOpenChange } = setup();

    const dialog = screen.getByRole('dialog', { name: 'Edit supplier' });
    const nameField = within(dialog).getByRole('textbox', { name: 'Name' });

    await user.clear(nameField);
    await user.type(nameField, 'Fresh Farms Updated');

    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(
      await within(dialog).findByText(
        'A supplier with this name already exists'
      )
    ).toBeVisible();
    expect(nameField).toHaveAccessibleDescription(
      'A supplier with this name already exists'
    );
    expect(
      screen.queryByRole('dialog', {
        name: 'A supplier with this name already exists',
      })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('dialog', {
        name: 'Supplier with this name already exists.',
      })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Edit supplier' })).toBeVisible();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it('updates active supplier contact details without submitting a name', async () => {
    updateSupplierMock.mockResolvedValue({
      ok: true,
      data: {
        ...supplier,
        status: SUPPLIER_STATUS.ACTIVE,
        email: 'updated@fresh.example',
      },
    });
    const user = userEvent.setup();
    const { onOpenChange, queryClient } = setup({
      supplier: {
        ...supplier,
        status: SUPPLIER_STATUS.ACTIVE,
      },
    });
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');
    const dialog = screen.getByRole('dialog', { name: 'Edit supplier' });
    const emailField = within(dialog).getByRole('textbox', { name: 'Email' });

    await user.clear(emailField);
    await user.type(emailField, 'updated@fresh.example');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(updateSupplierMock).toHaveBeenCalledWith({
      supplierId: 1,
      email: 'updated@fresh.example',
    });
    await waitFor(() =>
      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: suppliersQueryKeys.list,
      })
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('prevents another save while the update is in flight', async () => {
    let resolveUpdate:
      | ((value: Awaited<ReturnType<typeof updateSupplier>>) => void)
      | undefined;
    updateSupplierMock.mockReturnValue(
      new Promise((resolve) => {
        resolveUpdate = resolve;
      })
    );
    const user = userEvent.setup();

    setup();

    const dialog = screen.getByRole('dialog', { name: 'Edit supplier' });
    const nameField = within(dialog).getByRole('textbox', { name: 'Name' });
    const saveButton = within(dialog).getByRole('button', { name: 'Save' });

    await user.clear(nameField);
    await user.type(nameField, 'Fresh Farms Updated');
    await user.click(saveButton);

    expect(saveButton).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeVisible();

    resolveUpdate?.({
      ok: true,
      data: {
        ...supplier,
        name: 'Fresh Farms Updated',
      },
    });

    await screen.findByRole('button', { name: 'Save' });
  });

  it('surfaces a backend name error as a toast when editing an active supplier with name unmounted', async () => {
    updateSupplierMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: 'SUPPLIER_NAME_ALREADY_EXISTS',
        message: 'Supplier with this name already exists.',
        details: { name: 'Fresh Farms' },
      },
    });
    const user = userEvent.setup();
    const { onOpenChange } = setup({
      supplier: {
        ...supplier,
        status: SUPPLIER_STATUS.ACTIVE,
      },
    });
    const dialog = screen.getByRole('dialog', { name: 'Edit supplier' });
    const emailField = within(dialog).getByRole('textbox', { name: 'Email' });

    await user.clear(emailField);
    await user.type(emailField, 'updated@fresh.example');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    expect(
      await screen.findByRole('dialog', {
        name: 'A supplier with this name already exists',
      })
    ).toBeVisible();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
