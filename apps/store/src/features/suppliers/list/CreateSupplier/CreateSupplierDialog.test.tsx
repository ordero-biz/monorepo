import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createSupplier } from '@/lib/client/api/suppliers';
import { SUPPLIER_STATUS } from '@/lib/domain/suppliers/constants';
import { suppliersQueryKeys } from '@/lib/query/suppliers/suppliersQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { CreateSupplierDialog } from './CreateSupplierDialog';

const onOpenChangeMock = vi.fn();

vi.mock('@/lib/client/api/suppliers', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/suppliers')>(
    '@/lib/client/api/suppliers'
  )),
  createSupplier: vi.fn(),
}));

const createSupplierMock = vi.mocked(createSupplier);

const { setup } = prepareStoreSetup({
  component: CreateSupplierDialog,
  props: {
    onOpenChange: onOpenChangeMock,
    open: true,
  },
});

describe('CreateSupplierDialog', () => {
  beforeEach(() => {
    createSupplierMock.mockReset();
    onOpenChangeMock.mockClear();
  });

  it('shows name validation when submitted without the required value', async () => {
    const user = userEvent.setup();

    setup();

    const dialog = screen.getByRole('dialog', { name: 'Add supplier' });

    await user.click(
      within(dialog).getByRole('button', { name: 'Save draft' })
    );

    expect(within(dialog).getByText('Supplier name is required')).toBeVisible();
  });

  it('explains the effects of each supplier status', () => {
    setup();

    const dialog = screen.getByRole('dialog', { name: 'Add supplier' });

    expect(
      within(dialog).getByText(
        'Editable only. Cannot be used in supplies or tracked in analytics. Can be activated later'
      )
    ).toBeVisible();
    expect(
      within(dialog).getByText(
        'Fully functional. Can be used in supplies and tracked in analytics. Name and status cannot be edited after activation'
      )
    ).toBeVisible();
  });

  it('creates a supplier, closes the dialog, and invalidates the list', async () => {
    createSupplierMock.mockResolvedValue({
      ok: true,
      data: {
        id: 1,
        name: 'Fresh Farms',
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
    const dialog = screen.getByRole('dialog', { name: 'Add supplier' });

    await user.click(within(dialog).getByRole('textbox', { name: 'Name' }));
    await user.paste(' Fresh Farms ');
    await user.click(within(dialog).getByRole('textbox', { name: 'Email' }));
    await user.paste(' orders@fresh.example ');
    await user.click(within(dialog).getByRole('textbox', { name: 'Phone' }));
    await user.paste(' +1 555 0100 ');
    await user.click(within(dialog).getByRole('textbox', { name: 'Address' }));
    await user.paste(' 123 Market St ');
    await user.click(within(dialog).getByRole('textbox', { name: 'Comment' }));
    await user.paste(' Preferred produce supplier ');
    await user.click(within(dialog).getByRole('radio', { name: /^Active/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Activate' }));

    expect(createSupplierMock).toHaveBeenCalledWith({
      name: 'Fresh Farms',
      status: SUPPLIER_STATUS.ACTIVE,
      email: 'orders@fresh.example',
      phone: '+1 555 0100',
      address: '123 Market St',
      comment: 'Preferred produce supplier',
    });
    await waitFor(() =>
      expect(invalidateQueriesSpy).toHaveBeenCalledWith({
        queryKey: suppliersQueryKeys.list,
      })
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('shows backend errors and keeps the dialog open when submit fails', async () => {
    createSupplierMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: 'SUPPLIER_NAME_ALREADY_EXISTS',
        message: 'Supplier with this name already exists.',
        details: {
          name: 'Fresh Farms',
        },
      },
    });
    const user = userEvent.setup();
    const { onOpenChange } = setup();

    const dialog = screen.getByRole('dialog', { name: 'Add supplier' });
    const nameField = within(dialog).getByRole('textbox', {
      name: 'Name',
    });

    await user.click(nameField);
    await user.paste('Fresh Farms');
    await user.click(within(dialog).getByRole('textbox', { name: 'Email' }));
    await user.paste('orders@fresh.example');
    await user.click(within(dialog).getByRole('textbox', { name: 'Phone' }));
    await user.paste('+1 555 0100');
    await user.click(within(dialog).getByRole('textbox', { name: 'Address' }));
    await user.paste('123 Market St');
    await user.click(
      within(dialog).getByRole('button', { name: 'Save draft' })
    );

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
    expect(screen.getByRole('dialog', { name: 'Add supplier' })).toBeVisible();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it('prevents another save while creation is in flight', async () => {
    let resolveCreate:
      | ((value: Awaited<ReturnType<typeof createSupplier>>) => void)
      | undefined;
    createSupplierMock.mockReturnValue(
      new Promise((resolve) => {
        resolveCreate = resolve;
      })
    );
    const user = userEvent.setup();

    setup();

    const dialog = screen.getByRole('dialog', { name: 'Add supplier' });
    const nameField = within(dialog).getByRole('textbox', { name: 'Name' });
    const saveButton = within(dialog).getByRole('button', {
      name: 'Save draft',
    });

    await user.type(nameField, 'Fresh Farms');
    await user.click(saveButton);

    expect(saveButton).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeVisible();

    resolveCreate?.({
      ok: true,
      data: {
        id: 1,
        name: 'Fresh Farms',
        status: SUPPLIER_STATUS.DRAFT,
        email: null,
        phone: null,
        address: null,
        comment: null,
      },
    });

    await screen.findByRole('button', { name: 'Save draft' });
  });
});
