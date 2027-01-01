import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createSupply } from '@/lib/client/api/supplies';
import { SUPPLY_STATUS } from '@/lib/domain/supplies/constants';
import type { SupplyDetails } from '@/lib/domain/supplies/types';
import { suppliesQueryKeys } from '@/lib/query/supplies/suppliesQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import type {
  SupplyProductVariantFormValue,
  SupplySupplierSelection,
  SupplyWarehouseSelection,
} from '../../shared/SupplyEditorForm/types';
import { CreateSupply } from './CreateSupply';

const mocks = vi.hoisted(() => ({
  createSupply: vi.fn(),
  replace: vi.fn(),
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  useRouter: () => ({ replace: mocks.replace }),
}));

vi.mock('@/lib/client/api/supplies', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/supplies')>(
    '@/lib/client/api/supplies'
  )),
  createSupply: mocks.createSupply,
}));

vi.mock('@/features/warehouses/shared/WarehousesAsyncCombobox', () => ({
  WarehousesAsyncCombobox: ({
    value,
    onValueChange,
    label,
    errorText,
  }: {
    value: SupplyWarehouseSelection | null;
    onValueChange: (value: SupplyWarehouseSelection | null) => void;
    label: string;
    errorText?: string;
  }) => (
    <>
      <select
        aria-label={label}
        value={value?.id ?? ''}
        onChange={(event) =>
          onValueChange(
            event.currentTarget.value
              ? { id: 4, name: 'Main Warehouse', status: 'ACTIVE' }
              : null
          )
        }
      >
        <option value="">Select</option>
        <option value="4">Main Warehouse</option>
      </select>
      {errorText ? <span role="alert">{errorText}</span> : null}
    </>
  ),
}));

vi.mock('../../shared/SupplyEditorForm/selectors', async () => {
  return {
    ...(await vi.importActual<
      typeof import('../../shared/SupplyEditorForm/selectors')
    >('../../shared/SupplyEditorForm/selectors')),
    SuppliersAsyncCombobox: ({
      value,
      onValueChange,
      label,
      errorText,
    }: {
      value: SupplySupplierSelection | null;
      onValueChange: (value: SupplySupplierSelection | null) => void;
      label: string;
      errorText?: string;
    }) => (
      <>
        <select
          aria-label={label}
          value={value?.id ?? ''}
          onChange={(event) =>
            onValueChange(
              event.currentTarget.value
                ? { id: 3, name: 'Global Foods', status: 'ACTIVE' }
                : null
            )
          }
        >
          <option value="">Select</option>
          <option value="3">Global Foods</option>
        </select>
        {errorText ? <span role="alert">{errorText}</span> : null}
      </>
    ),
  };
});

vi.mock(
  '@/features/products/shared/ProductVariantsAsyncCombobox',
  async () => ({
    ...(await vi.importActual<
      typeof import('@/features/products/shared/ProductVariantsAsyncCombobox')
    >('@/features/products/shared/ProductVariantsAsyncCombobox')),
    ProductVariantsAsyncCombobox: ({
      'aria-label': ariaLabel,
      value,
      onBlur,
      onValueChange,
      errorText,
    }: {
      'aria-label': string;
      value: SupplyProductVariantFormValue | null;
      onBlur: () => void;
      onValueChange: (value: SupplyProductVariantFormValue | null) => void;
      errorText?: string;
    }) => (
      <>
        <select
          aria-label={ariaLabel}
          onBlur={onBlur}
          value={value?.id ?? ''}
          onChange={(event) =>
            onValueChange(
              event.currentTarget.value
                ? {
                    id: 11,
                    name: 'Jasmine Rice 5kg',
                    sku: 'RICE-5KG',
                    unitOfMeasurement: {
                      id: 2,
                      name: 'Bag',
                      symbol: 'bag',
                      status: 'ACTIVE',
                    },
                  }
                : null
            )
          }
        >
          <option value="">Select</option>
          <option value="11">Jasmine Rice 5kg</option>
        </select>
        {errorText ? <span role="alert">{errorText}</span> : null}
      </>
    ),
  })
);

const createSupplyMock = vi.mocked(createSupply);

const savedSupply: SupplyDetails = {
  comment: null,
  completedAt: null,
  completedBy: null,
  supplierInvoiceNumber: null,
  createdAt: '2026-10-28T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-28T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  supplier: { id: 3, name: 'Global Foods', status: 'ACTIVE' },
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  status: SUPPLY_STATUS.DRAFT,
  supplyNumber: 'SUP-001',

  totalPrice: 560,
  version: 1,
  supplyEntries: [
    {
      comment: null,

      id: 17,
      productVariant: {
        barcode: '',
        id: 11,
        name: 'Jasmine Rice 5kg',
        sku: 'RICE-5KG',
      },
      unitOfMeasurement: {
        id: 2,
        name: 'Bag',
        status: 'ACTIVE',
        symbol: 'bag',
      },
      quantity: 20,
      unitPrice: 28,
    },
  ],
};

const { setup } = prepareStoreSetup({ component: CreateSupply });

const fillMetadata = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.selectOptions(screen.getByLabelText('Supplier'), '3');
  await user.selectOptions(screen.getByLabelText('Warehouse'), '4');
  await user.click(screen.getByLabelText(/Supply number/));
  await user.paste(' SUP-001 ');
};

const addCompleteEntry = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.selectOptions(screen.getByLabelText('Product for row 1'), '11');
  await user.type(screen.getByLabelText('Quantity for row 1'), '20');
  await user.type(screen.getByLabelText('Unit price for row 1'), '28');
};

describe('CreateSupply', () => {
  beforeEach(() => {
    createSupplyMock.mockReset();
    mocks.replace.mockReset();
  });

  it('validates supply number after blur and clears the error when corrected', async () => {
    const user = userEvent.setup();
    setup();
    const number = screen.getByRole('textbox', { name: /Supply number/ });

    expect(
      screen.queryByText('Supply number is required')
    ).not.toBeInTheDocument();
    await user.type(number, ' ');
    expect(
      screen.queryByText('Supply number is required')
    ).not.toBeInTheDocument();
    await user.tab();
    expect(number).toHaveAccessibleDescription('Supply number is required');
    await user.type(number, 'SUP-001');
    expect(
      screen.queryByText('Supply number is required')
    ).not.toBeInTheDocument();
    await user.clear(number);
    expect(number).toHaveAccessibleDescription('Supply number is required');
    expect(createSupplyMock).not.toHaveBeenCalled();
  });

  it('updates required field errors after a rejected submission without another submit', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(screen.getByText('Select a supplier')).toBeVisible();
    expect(screen.getByText('Select a warehouse')).toBeVisible();
    expect(screen.getByText('Supply number is required')).toBeVisible();

    await fillMetadata(user);
    expect(screen.queryByText('Select a supplier')).not.toBeInTheDocument();
    expect(screen.queryByText('Select a warehouse')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Supply number is required')
    ).not.toBeInTheDocument();
    expect(createSupplyMock).not.toHaveBeenCalled();
  });

  it('does not reveal errors on unchanged row fields when another field changes', async () => {
    const user = userEvent.setup();
    setup();
    await fillMetadata(user);
    const product = screen.getByRole('combobox', { name: 'Product for row 1' });
    const quantity = screen.getByRole('textbox', {
      name: 'Quantity for row 1',
    });
    const unitPrice = screen.getByRole('textbox', {
      name: 'Unit price for row 1',
    });

    await user.click(product);
    await user.click(quantity);
    await user.type(unitPrice, '5');

    expect(screen.queryByText('Select a product')).not.toBeInTheDocument();
    expect(screen.queryByText('Quantity is required')).not.toBeInTheDocument();

    await user.type(quantity, '0');
    expect(quantity).toHaveAccessibleDescription(
      'Quantity must be greater than 0'
    );
    expect(screen.queryByText('Select a product')).not.toBeInTheDocument();

    await user.selectOptions(product, '11');
    await user.selectOptions(product, '');
    expect(screen.getByText('Select a product')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(createSupplyMock).not.toHaveBeenCalled();
  });

  it('revalidates partially filled rows live after submit and ignores a cleared blank row', async () => {
    const user = userEvent.setup();
    setup();
    await fillMetadata(user);
    const comment = screen.getByRole('textbox', { name: 'Comment for row 1' });
    await user.type(comment, 'Note');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(screen.getByText('Select a product')).toBeVisible();
    expect(screen.getByText('Quantity is required')).toBeVisible();
    expect(screen.getByText('Unit price is required')).toBeVisible();

    const quantity = screen.getByRole('textbox', {
      name: 'Quantity for row 1',
    });
    await user.type(quantity, '0');
    expect(quantity).toHaveAccessibleDescription(
      'Quantity must be greater than 0'
    );
    await user.clear(quantity);
    await user.type(quantity, '2');
    expect(quantity).not.toHaveAttribute('aria-invalid', 'true');
    await user.clear(quantity);
    await user.clear(comment);
    expect(screen.queryByText('Select a product')).not.toBeInTheDocument();
    expect(screen.queryByText('Quantity is required')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Unit price is required')
    ).not.toBeInTheDocument();
    expect(createSupplyMock).not.toHaveBeenCalled();
  });

  it('blocks finalization for an incomplete extra row and allows it after that row is cleared', async () => {
    const user = userEvent.setup();
    createSupplyMock.mockResolvedValue({ ok: true, data: savedSupply });
    setup();
    await fillMetadata(user);
    await addCompleteEntry(user);
    await user.click(
      screen.getByRole('button', { name: '+ Add another product' })
    );
    const comment = screen.getByLabelText('Comment for row 2');
    await user.type(comment, 'A');
    await user.click(screen.getByRole('button', { name: 'Finalize supply' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Finalize supply' })).getByRole(
        'button',
        { name: 'Finalize supply' }
      )
    );

    expect(
      screen.getByRole('textbox', { name: 'Quantity for row 2' })
    ).toHaveAccessibleDescription('Quantity is required');
    expect(screen.getByText('Select a product')).toBeVisible();
    expect(createSupplyMock).not.toHaveBeenCalled();

    await user.clear(comment);
    expect(screen.queryByText('Quantity is required')).not.toBeInTheDocument();
    expect(screen.queryByText('Select a product')).not.toBeInTheDocument();
    await user.type(comment, 'B');
    expect(screen.queryByText('Quantity is required')).not.toBeInTheDocument();
    expect(screen.queryByText('Select a product')).not.toBeInTheDocument();
    await user.clear(comment);
    await user.click(screen.getByRole('button', { name: 'Finalize supply' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Finalize supply' })).getByRole(
        'button',
        { name: 'Finalize supply' }
      )
    );

    await waitFor(() =>
      expect(createSupplyMock).toHaveBeenCalledExactlyOnceWith({
        supplierId: 3,
        warehouseId: 4,
        supplyNumber: 'SUP-001',
        supplyEntries: [
          {
            productVariantId: 11,
            quantity: 20,
            unitPrice: 28,
          },
        ],
        status: SUPPLY_STATUS.COMPLETED,
      })
    );
  });

  it('starts with one empty product row and explains why it cannot be finalized', async () => {
    const user = userEvent.setup();
    setup();

    expect(screen.getByRole('table', { name: 'Supply entries' })).toBeVisible();
    expect(
      screen.getByRole('img', { name: 'Product image unavailable' })
    ).toBeVisible();
    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toBeVisible();
    expect(
      screen.getByRole('checkbox', { name: 'Select all supply entries' })
    ).toBeVisible();
    expect(
      screen.getByRole('checkbox', { name: 'Select supply entry' })
    ).toBeEnabled();
    expect(
      screen.getByRole('button', { name: 'Finalize supply' })
    ).toBeEnabled();

    await fillMetadata(user);
    await user.click(screen.getByRole('button', { name: 'Finalize supply' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Finalize supply' })).getByRole(
        'button',
        { name: 'Finalize supply' }
      )
    );

    expect(
      await screen.findByText('Add at least one product before finalizing.')
    ).toBeVisible();
    expect(createSupplyMock).not.toHaveBeenCalled();
  });

  it('keeps unchanged row fields free of errors after an empty finalization attempt', async () => {
    const user = userEvent.setup();
    setup();
    await fillMetadata(user);
    await user.click(screen.getByRole('button', { name: 'Finalize supply' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Finalize supply' })).getByRole(
        'button',
        { name: 'Finalize supply' }
      )
    );
    expect(
      await screen.findByText('Add at least one product before finalizing.')
    ).toBeVisible();

    const product = screen.getByRole('combobox', { name: 'Product for row 1' });
    await user.selectOptions(product, '11');
    expect(screen.getByText('bag')).toBeVisible();
    expect(screen.getByText('bag').parentElement).toHaveAttribute(
      'title',
      'Bag (bag)'
    );
    expect(screen.queryByText('Quantity is required')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Unit price is required')
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Finalize supply' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Finalize supply' })).getByRole(
        'button',
        { name: 'Finalize supply' }
      )
    );
    expect(screen.getByText('Quantity is required')).toBeVisible();
    expect(screen.getByText('Unit price is required')).toBeVisible();
    expect(createSupplyMock).not.toHaveBeenCalled();

    await user.selectOptions(product, '');
    expect(screen.queryByText('bag')).not.toBeInTheDocument();
    expect(screen.queryByText('Quantity is required')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Unit price is required')
    ).not.toBeInTheDocument();

    await user.selectOptions(product, '11');
    expect(screen.getByText('bag')).toBeVisible();
    expect(screen.queryByText('Quantity is required')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Unit price is required')
    ).not.toBeInTheDocument();
  });

  it('keeps the row total and action bar in sync when editing a complete row', async () => {
    const user = userEvent.setup();
    setup();
    await addCompleteEntry(user);
    await user.click(
      screen.getByRole('button', { name: '+ Add another product' })
    );
    const table = within(screen.getByRole('table', { name: 'Supply entries' }));
    const actions = screen.getByRole('complementary', {
      name: 'Supply creation actions',
    });
    const quantity = table.getByLabelText('Quantity for row 1');
    const price = table.getByLabelText('Unit price for row 1');

    expect(table.getByText('$560.00')).toBeVisible();
    expect(actions).toHaveTextContent('1 product · Total $560.00');

    await user.clear(quantity);
    expect(actions).toHaveTextContent('0 products · Total $0.00');
    await user.type(quantity, '3');
    expect(table.getByText('$84.00')).toBeVisible();
    expect(actions).toHaveTextContent('1 product · Total $84.00');

    await user.clear(price);
    await user.type(price, '0');
    expect(actions).toHaveTextContent('1 product · Total $0.00');
    expect(table.getByLabelText('Quantity for row 2')).toHaveValue('');
  });

  it('disables deletion of the only blank row and enables it once the row has data', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('button', { name: 'Actions for supply entry' })
    );
    expect(
      await screen.findByRole('menuitem', { name: 'Delete' })
    ).toHaveAttribute('aria-disabled', 'true');
    await user.keyboard('{Escape}');
    await user.type(
      screen.getByRole('textbox', { name: 'Comment for row 1' }),
      'Remove this row'
    );
    await user.click(
      screen.getByRole('button', { name: 'Actions for supply entry' })
    );
    const deleteAction = await screen.findByRole('menuitem', {
      name: 'Delete',
    });
    expect(deleteAction).not.toHaveAttribute('aria-disabled', 'true');
    await user.click(deleteAction);

    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toHaveValue('');
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 2' })
    ).not.toBeInTheDocument();
    const addProduct = screen.getByRole('button', {
      name: '+ Add another product',
    });
    expect(
      screen.getByRole('button', { name: 'Actions for supply entry' })
    ).toBeVisible();
    expect(addProduct).toBeDisabled();
    expect(createSupplyMock).not.toHaveBeenCalled();
  });

  it('disables bulk deletion of the only blank row', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('checkbox', { name: 'Select supply entry' })
    );

    expect(
      screen.getByRole('checkbox', { name: 'Select all supply entries' })
    ).toBeChecked();
    const bulkActions = screen.getByRole('complementary', {
      name: 'Supply entry bulk actions',
    });
    expect(within(bulkActions).getByText('1 selected')).toBeVisible();
    expect(
      within(bulkActions).getByRole('button', { name: 'Delete' })
    ).toBeDisabled();
    await user.click(
      within(bulkActions).getByRole('button', { name: 'Delete' })
    );

    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toHaveValue('');
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 2' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '+ Add another product' })
    ).toBeDisabled();
    await user.click(
      within(bulkActions).getByRole('button', { name: 'Clear selection' })
    );
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeVisible();
  });

  it('allows deleting an empty row when another product row remains', async () => {
    const user = userEvent.setup();
    setup();
    await addCompleteEntry(user);
    await user.click(
      screen.getByRole('button', { name: '+ Add another product' })
    );
    await user.click(
      screen.getByRole('button', { name: 'Actions for supply entry' })
    );
    const deleteAction = await screen.findByRole('menuitem', {
      name: 'Delete',
    });
    expect(deleteAction).not.toHaveAttribute('aria-disabled', 'true');
    await user.click(deleteAction);

    expect(
      screen.queryByRole('combobox', { name: 'Product for row 2' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toHaveValue('11');
    expect(
      screen.getByRole('button', { name: '+ Add another product' })
    ).toBeEnabled();
  });

  it('adds a row only on request and disables adding until the last row has a product', async () => {
    const user = userEvent.setup();
    setup();
    const addProduct = screen.getByRole('button', {
      name: '+ Add another product',
    });
    expect(addProduct).toBeDisabled();

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Product for row 1' }),
      '11'
    );

    expect(
      screen.queryByRole('combobox', { name: 'Product for row 2' })
    ).not.toBeInTheDocument();
    expect(addProduct).toBeEnabled();
    expect(screen.getByText('JR')).toBeVisible();
    expect(
      screen.getByRole('checkbox', { name: 'Select Jasmine Rice 5kg' })
    ).toBeVisible();
    expect(
      screen.getByRole('textbox', { name: 'Quantity for row 1' })
    ).not.toHaveAttribute('readonly');
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Product for row 1' }),
      ''
    );
    expect(addProduct).toBeDisabled();
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Product for row 1' }),
      '11'
    );
    await user.click(addProduct);
    expect(
      screen.getByRole('combobox', { name: 'Product for row 2' })
    ).toHaveValue('');
    expect(addProduct).toBeDisabled();
    await user.click(addProduct);
    await user.click(
      screen.getByRole('checkbox', { name: 'Select all supply entries' })
    );
    expect(
      screen.getByRole('checkbox', { name: 'Select Jasmine Rice 5kg' })
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Select supply entry' })
    ).toBeChecked();
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 3' })
    ).not.toBeInTheDocument();
    expect(createSupplyMock).not.toHaveBeenCalled();
  });

  it('replaces the save actions with a bulk delete action for selected entries', async () => {
    const user = userEvent.setup();
    setup();
    await addCompleteEntry(user);

    await user.click(
      screen.getByRole('checkbox', { name: 'Select Jasmine Rice 5kg' })
    );

    const bulkActions = screen.getByRole('complementary', {
      name: 'Supply entry bulk actions',
    });
    expect(within(bulkActions).getByText('1 selected')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Save draft' })).toBeNull();

    await user.click(
      within(bulkActions).getByRole('button', { name: 'Delete' })
    );

    expect(
      screen.queryByRole('checkbox', { name: 'Select Jasmine Rice 5kg' })
    ).toBeNull();
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 2' })
    ).not.toBeInTheDocument();
    const addProduct = screen.getByRole('button', {
      name: '+ Add another product',
    });
    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toHaveValue('');
    expect(addProduct).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeVisible();
  });

  it('saves a metadata-only draft without submitting the blank product row', async () => {
    const user = userEvent.setup();
    createSupplyMock.mockResolvedValue({ ok: true, data: savedSupply });
    const { queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');
    await fillMetadata(user);

    await user.click(screen.getByRole('textbox', { name: 'Supply number' }));
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(createSupplyMock).toHaveBeenCalledWith({
        supplierId: 3,
        warehouseId: 4,
        supplyNumber: 'SUP-001',
        supplyEntries: [],
        status: SUPPLY_STATUS.DRAFT,
      });
    });
    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith('/warehouse/supplies/9');
    });
    expect(queryClient.getQueryData(suppliesQueryKeys.detail(9))).toEqual(
      savedSupply
    );
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: suppliesQueryKeys.list,
    });
    expect(invalidateQueriesSpy).not.toHaveBeenCalledWith({
      queryKey: warehousesQueryKeys.stock(savedSupply.warehouse.id),
    });
    expect(invalidateQueriesSpy).not.toHaveBeenCalledWith({
      queryKey: warehousesQueryKeys.detail(savedSupply.warehouse.id),
    });
  });

  it('submits COMPLETED only after confirming finalization', async () => {
    const user = userEvent.setup();
    createSupplyMock.mockResolvedValue({
      ok: true,
      data: { ...savedSupply, status: SUPPLY_STATUS.COMPLETED },
    });
    const { queryClient } = setup();
    const stockPageKeys = [1, 2].map((page) =>
      warehousesQueryKeys.stockPage(savedSupply.warehouse.id, {
        page,
        size: 10,
      })
    );
    const warehouseDetailKey = warehousesQueryKeys.detail(
      savedSupply.warehouse.id
    );
    const otherWarehouseDetailKey = warehousesQueryKeys.detail(99);
    for (const queryKey of [warehouseDetailKey, otherWarehouseDetailKey]) {
      queryClient.setQueryData(queryKey, { totalPrice: 0 });
    }
    const otherWarehouseKey = warehousesQueryKeys.stockPage(99);
    for (const queryKey of [...stockPageKeys, otherWarehouseKey]) {
      queryClient.setQueryData(queryKey, {
        content: [],
        page: { number: 0, size: 10, totalElements: 0, totalPages: 0 },
      });
    }
    await fillMetadata(user);
    await addCompleteEntry(user);

    await user.click(screen.getByRole('button', { name: 'Finalize supply' }));

    const dialog = screen.getByRole('dialog', { name: 'Finalize supply' });
    expect(dialog).toBeVisible();
    expect(createSupplyMock).not.toHaveBeenCalled();

    await user.click(
      within(dialog).getByRole('button', { name: 'Finalize supply' })
    );

    await waitFor(() => {
      expect(createSupplyMock).toHaveBeenCalledWith({
        supplierId: 3,
        warehouseId: 4,
        supplyNumber: 'SUP-001',
        supplyEntries: [
          {
            productVariantId: 11,
            quantity: 20,
            unitPrice: 28,
          },
        ],
        status: SUPPLY_STATUS.COMPLETED,
      });
    });
    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith('/warehouse/supplies/9');
    });
    expect(queryClient.getQueryState(warehouseDetailKey)?.isInvalidated).toBe(
      true
    );
    expect(
      queryClient.getQueryState(otherWarehouseDetailKey)?.isInvalidated
    ).toBe(false);
    for (const queryKey of stockPageKeys) {
      expect(queryClient.getQueryState(queryKey)?.isInvalidated).toBe(true);
    }
    expect(queryClient.getQueryState(otherWarehouseKey)?.isInvalidated).toBe(
      false
    );
  });

  it('can save an empty draft after a failed finalization and removal of its entry', async () => {
    const user = userEvent.setup();
    createSupplyMock.mockResolvedValue({ ok: true, data: savedSupply });
    setup();
    await fillMetadata(user);
    await addCompleteEntry(user);
    const number = screen.getByRole('textbox', { name: /Supply number/ });
    await user.clear(number);
    await user.click(screen.getByRole('button', { name: 'Finalize supply' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Finalize supply' })).getByRole(
        'button',
        { name: 'Finalize supply' }
      )
    );
    expect(number).toHaveAccessibleDescription('Supply number is required');
    expect(createSupplyMock).not.toHaveBeenCalled();

    await user.type(number, 'SUP-001');
    await user.click(
      screen.getByRole('checkbox', { name: 'Select Jasmine Rice 5kg' })
    );
    await user.click(
      within(
        screen.getByRole('complementary', { name: 'Supply entry bulk actions' })
      ).getByRole('button', { name: 'Delete' })
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(createSupplyMock).toHaveBeenCalledExactlyOnceWith({
        supplierId: 3,
        warehouseId: 4,
        supplyNumber: 'SUP-001',
        supplyEntries: [],
        status: SUPPLY_STATUS.DRAFT,
      })
    );
  });

  it('keeps caches and navigation unchanged when saving fails', async () => {
    const user = userEvent.setup();
    createSupplyMock.mockResolvedValue({
      ok: false,
      error: { message: 'Could not save the supply.', status: 500 },
    });
    const { queryClient } = setup();
    const setQueryDataSpy = vi.spyOn(queryClient, 'setQueryData');
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');
    await fillMetadata(user);

    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('Could not save the supply.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
    expect(setQueryDataSpy).not.toHaveBeenCalled();
    expect(invalidateQueriesSpy).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('keeps save actions pending until the workflow callback finishes', async () => {
    const user = userEvent.setup();
    createSupplyMock.mockResolvedValue({ ok: true, data: savedSupply });
    const { queryClient } = setup();
    const invalidation = Promise.withResolvers<void>();
    vi.spyOn(queryClient, 'invalidateQueries').mockReturnValue(
      invalidation.promise
    );
    await fillMetadata(user);
    await addCompleteEntry(user);
    const addProduct = screen.getByRole('button', {
      name: '+ Add another product',
    });
    expect(addProduct).toBeEnabled();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(
      await screen.findByRole('button', { name: 'Saving...' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Finalize supply' })
    ).toBeDisabled();
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(addProduct).toBeDisabled();

    await act(async () => invalidation.resolve());

    expect(
      await screen.findByRole('button', { name: 'Save draft' })
    ).toBeEnabled();
    expect(mocks.replace).toHaveBeenCalledWith('/warehouse/supplies/9');
    expect(addProduct).toBeEnabled();
  });

  it('restores save actions after validation rejects a submission', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('Supply number is required')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
    expect(createSupplyMock).not.toHaveBeenCalled();
  });
  it('keeps errors on the surviving product after deleting two selected rows', async () => {
    const user = userEvent.setup();
    setup();
    await fillMetadata(user);
    for (const index of [1, 2]) {
      await user.selectOptions(
        screen.getByLabelText(`Product for row ${index}`),
        '11'
      );
      await user.click(
        screen.getByRole('button', { name: '+ Add another product' })
      );
    }
    await user.type(screen.getByLabelText('Comment for row 3'), 'Keep');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(screen.getAllByText('Quantity is required')).toHaveLength(3);
    for (const checkbox of screen.getAllByRole('checkbox', {
      name: 'Select Jasmine Rice 5kg',
    })) {
      await user.click(checkbox);
    }
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByLabelText('Comment for row 1')).toHaveValue('Keep');
    expect(
      screen.getByLabelText('Quantity for row 1')
    ).toHaveAccessibleDescription('Quantity is required');
    expect(screen.getAllByText('Quantity is required')).toHaveLength(1);
    await user.clear(screen.getByLabelText('Comment for row 1'));
    expect(screen.queryByText('Quantity is required')).not.toBeInTheDocument();
    expect(createSupplyMock).not.toHaveBeenCalled();
  });

  it('maps server errors past a blank entry and clears only the corrected field', async () => {
    const user = userEvent.setup();
    createSupplyMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          'supplyEntries[0].quantity': {
            code: 'SUPPLY_ENTRY_QTY_MUST_BE_POSITIVE',
          },
          'supplyEntries.0.unitPrice': {
            code: 'SUPPLY_ENTRY_UNIT_PRICE_MUST_NOT_BE_NEGATIVE',
          },
        },
      },
    });
    setup();
    await fillMetadata(user);
    await user.selectOptions(screen.getByLabelText('Product for row 1'), '11');
    await user.click(
      screen.getByRole('button', { name: '+ Add another product' })
    );
    await user.selectOptions(screen.getByLabelText('Product for row 1'), '');
    await user.selectOptions(screen.getByLabelText('Product for row 2'), '11');
    const quantity = screen.getByLabelText('Quantity for row 2');
    const price = screen.getByLabelText('Unit price for row 2');
    await user.type(quantity, '2');
    await user.type(price, '3');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(quantity).toHaveFocus());
    expect(
      screen.getByText('1 product needs attention. First error in row 2.')
    ).toBeVisible();
    expect(quantity).toHaveAccessibleDescription(
      'Quantity must be greater than 0'
    );
    expect(price).toHaveAccessibleDescription(
      'Unit price must be 0 or greater'
    );
    expect(
      screen.queryByRole('dialog', { name: 'Bad Request' })
    ).not.toBeInTheDocument();
    await user.type(quantity, '1');
    expect(quantity).toHaveAccessibleDescription('');
    expect(price).toHaveAccessibleDescription(
      'Unit price must be 0 or greater'
    );
  });

  it('focuses collection and row notices without offering a dead field link', async () => {
    const user = userEvent.setup();
    createSupplyMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          supplyEntries: { code: 'SUPPLY_ENTRIES_INVALID' },
          'supplyEntries.0': { code: 'SUPPLY_ENTRY_INVALID' },
          'supplyEntries[0].rule.code': {
            code: 'SUPPLY_ENTRY_RULE_INVALID',
          },
        },
      },
    });
    setup();
    await fillMetadata(user);
    await addCompleteEntry(user);
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    const notice = await screen.findByText('This field needs attention.');
    const details = screen.getByRole('region', { name: 'Product notices' });
    await waitFor(() => expect(details).toHaveFocus());
    expect(details).toHaveAttribute('tabindex', '0');
    expect(details).toContainElement(notice);
    const announcement = within(details).getByRole('status');
    expect(announcement).toHaveTextContent(/^2 product notices\.$/);
    expect(
      screen.getByRole('complementary', { name: 'Supply creation actions' })
    ).toContainElement(notice);
    expect(
      screen.getByText('Row 1: This field needs attention.')
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Go to first product error' })
    ).toBeNull();
    await user.type(screen.getByLabelText('Quantity for row 1'), '1');
    expect(screen.queryByText('Row 1: This field needs attention.')).toBeNull();
    expect(notice).toBeVisible();
    expect(announcement).toHaveTextContent(/^1 product notice\.$/);
  });

  it('prioritizes editable errors and keeps other notices with their product after removal', async () => {
    const user = userEvent.setup();
    createSupplyMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          'supplyEntries[0].rule': { code: 'SUPPLY_ENTRY_RULE_INVALID' },
          'supplyEntries.1': { code: 'SUPPLY_ENTRY_INVALID' },
          'supplyEntries[1].unitPrice': { code: 'SUPPLY_ENTRY_PRICE_INVALID' },
        },
      },
    });
    setup();
    await fillMetadata(user);
    await addCompleteEntry(user);
    await user.click(
      screen.getByRole('button', { name: '+ Add another product' })
    );
    await user.selectOptions(screen.getByLabelText('Product for row 2'), '11');
    await user.type(screen.getByLabelText('Quantity for row 2'), '2');
    const price = screen.getByLabelText('Unit price for row 2');
    await user.type(price, '3');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(price).toHaveFocus());
    expect(
      screen.getByText('Row 1: This field needs attention.')
    ).toBeVisible();
    expect(
      screen.getByText('Row 2: This field needs attention.')
    ).toBeVisible();
    const details = screen.getByRole('region', { name: 'Product notices' });
    expect(within(details).getByRole('status')).toHaveTextContent(
      /^2 product notices\. First editable error in row 2\.$/
    );
    await user.click(
      screen.getAllByRole('checkbox', { name: 'Select Jasmine Rice 5kg' })[0]
    );
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.queryByText('Row 2: This field needs attention.')).toBeNull();
    expect(
      screen.getByText('Row 1: This field needs attention.')
    ).toBeVisible();
    expect(within(details).getByRole('status')).toHaveTextContent(
      /^1 product notice\. First editable error in row 1\.$/
    );
    await user.click(
      screen.getByRole('button', { name: 'Go to first product error' })
    );
    await waitFor(() =>
      expect(screen.getByLabelText('Unit price for row 1')).toHaveFocus()
    );
  });

  it('binds SUPPLY_NUMBER_ALREADY_EXISTS to supplyNumber without a redundant toast', async () => {
    const user = userEvent.setup();
    createSupplyMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message: 'Supply with this number already exists.',
        code: 'SUPPLY_NUMBER_ALREADY_EXISTS',
      },
    });
    setup();
    await fillMetadata(user);
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    const supplyNumber = screen.getByRole('textbox', {
      name: /Supply number/,
    });
    expect(
      await screen.findByText('A supply with this number already exists')
    ).toBeVisible();
    expect(supplyNumber).toHaveAccessibleDescription(
      'A supply with this number already exists'
    );
    expect(
      screen.queryByRole('dialog', {
        name: 'A supply with this number already exists',
      })
    ).not.toBeInTheDocument();
  });

  it('highlights duplicate product rows on SUPPLY_ENTRY_DUPLICATED_IN_REQUEST without a redundant toast', async () => {
    const user = userEvent.setup();
    createSupplyMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message:
          'The same product variant cannot appear more than once in a supply.',
        code: 'SUPPLY_ENTRY_DUPLICATED_IN_REQUEST',
        details: {},
      },
    });
    setup();
    await fillMetadata(user);
    await addCompleteEntry(user);
    await user.click(
      screen.getByRole('button', { name: '+ Add another product' })
    );
    await user.selectOptions(screen.getByLabelText('Product for row 2'), '11');
    await user.type(screen.getByLabelText('Quantity for row 2'), '2');
    await user.type(screen.getByLabelText('Unit price for row 2'), '10');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    const expectedMessage =
      'The same product variant cannot appear more than once in a supply';
    await waitFor(() =>
      expect(screen.getAllByText(expectedMessage)).toHaveLength(2)
    );
    expect(
      screen.getByText('2 products need attention. First error in row 1.')
    ).toBeVisible();
    expect(
      screen.queryByRole('dialog', { name: expectedMessage })
    ).not.toBeInTheDocument();

    // Removing one duplicate row clears the stale error on the surviving row.
    await user.click(
      screen.getAllByRole('checkbox', { name: 'Select Jasmine Rice 5kg' })[1]
    );
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() =>
      expect(screen.queryByText(expectedMessage)).not.toBeInTheDocument()
    );
  });

  it('keeps a newly appended row quiet after a rejected draft', async () => {
    const user = userEvent.setup();
    setup();
    await user.selectOptions(screen.getByLabelText('Product for row 1'), '11');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await user.click(
      screen.getByRole('button', { name: '+ Add another product' })
    );
    await user.type(screen.getByLabelText('Comment for row 2'), 'new');
    expect(screen.getAllByText('Quantity is required')).toHaveLength(1);
    expect(screen.getByLabelText('Quantity for row 2')).not.toHaveAttribute(
      'aria-invalid',
      'true'
    );
  });
});
