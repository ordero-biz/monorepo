import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createSurplus } from '@/lib/client/api/surpluses';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { surplusesQueryKeys } from '@/lib/query/surpluses/surplusesQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import type {
  SurplusProductVariantFormValue,
  SurplusWarehouseSelection,
} from '../../shared/SurplusEditorForm/types';
import { CreateSurplus } from './CreateSurplus';

const mocks = vi.hoisted(() => ({
  createSurplus: vi.fn(),
  replace: vi.fn(),
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  useRouter: () => ({ replace: mocks.replace }),
}));

vi.mock('@/lib/client/api/surpluses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/surpluses')>(
    '@/lib/client/api/surpluses'
  )),
  createSurplus: mocks.createSurplus,
}));

vi.mock('@/features/warehouses/shared/WarehousesAsyncCombobox', () => ({
  WarehousesAsyncCombobox: ({
    value,
    onValueChange,
    label,
    errorText,
  }: {
    value: SurplusWarehouseSelection | null;
    onValueChange: (value: SurplusWarehouseSelection | null) => void;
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
      value: SurplusProductVariantFormValue | null;
      onBlur: () => void;
      onValueChange: (value: SurplusProductVariantFormValue | null) => void;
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

const createSurplusMock = vi.mocked(createSurplus);

const savedSurplus: SurplusDetails = {
  comment: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-10-28T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-10-28T10:00:00Z',
  updatedBy: 'owner@example.test',

  id: 9,
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
  warehouseTransfer: null,
  type: 'MANUAL',
  status: SURPLUS_STATUS.DRAFT,
  surplusNumber: 'SUR-001',

  totalPrice: 560,
  version: 1,
  surplusEntries: [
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
      unitCost: 28,
    },
  ],
};

const { setup } = prepareStoreSetup({ component: CreateSurplus });

const fillMetadata = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.selectOptions(screen.getByLabelText('Warehouse'), '4');
  await user.click(screen.getByLabelText(/Surplus number/));
  await user.paste(' SUR-001 ');
};

const addCompleteEntry = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.selectOptions(screen.getByLabelText('Product for row 1'), '11');
  await user.type(screen.getByLabelText('Quantity for row 1'), '20');
  await user.type(screen.getByLabelText('Unit price for row 1'), '28');
};

describe('CreateSurplus', () => {
  beforeEach(() => {
    createSurplusMock.mockReset();
    mocks.replace.mockReset();
  });

  it('focuses the rejected price and keeps unrelated row errors during correction', async () => {
    const user = userEvent.setup();
    createSurplusMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          'surplusEntries[0].unitCost': { code: 'SURPLUS_ENTRY_COST_INVALID' },
          'surplusEntries.0.comment': { code: 'SURPLUS_ENTRY_COMMENT_INVALID' },
          'surplusEntries.0': { code: 'SURPLUS_ENTRY_INVALID' },
          surplusEntries: { code: 'SURPLUS_ENTRIES_INVALID' },
        },
      },
    });
    setup();
    await fillMetadata(user);
    await addCompleteEntry(user);
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    const price = screen.getByLabelText('Unit price for row 1');
    await waitFor(() => expect(price).toHaveFocus());
    expect(price).toHaveAccessibleDescription('This field needs attention.');
    expect(
      screen.getByText('Row 1: This field needs attention.')
    ).toBeVisible();
    await user.clear(price);
    await user.type(price, '0');
    expect(price).toHaveAccessibleDescription('');
    expect(
      screen.queryByText('Row 1: This field needs attention.')
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Product notices' })
    ).toHaveTextContent('This field needs attention.');
    await user.click(
      screen.getByRole('button', { name: 'Go to first product error' })
    );
    const comment = screen.getByLabelText('Comment for row 1');
    await waitFor(() => expect(comment).toHaveFocus());
    expect(comment).toHaveAccessibleDescription('This field needs attention.');
  });

  it('validates surplus number after blur and clears the error when corrected', async () => {
    const user = userEvent.setup();
    setup();
    const number = screen.getByRole('textbox', { name: /Surplus number/ });

    expect(
      screen.queryByText('Surplus number is required')
    ).not.toBeInTheDocument();
    await user.type(number, ' ');
    expect(
      screen.queryByText('Surplus number is required')
    ).not.toBeInTheDocument();
    await user.tab();
    expect(number).toHaveAccessibleDescription('Surplus number is required');
    await user.type(number, 'SUR-001');
    expect(
      screen.queryByText('Surplus number is required')
    ).not.toBeInTheDocument();
    await user.clear(number);
    expect(number).toHaveAccessibleDescription('Surplus number is required');
    expect(createSurplusMock).not.toHaveBeenCalled();
  });

  it('updates required field errors after a rejected submission without another submit', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(screen.getByText('Select a warehouse')).toBeVisible();
    expect(screen.getByText('Surplus number is required')).toBeVisible();

    await fillMetadata(user);
    expect(screen.queryByText('Select a warehouse')).not.toBeInTheDocument();
    expect(
      screen.queryByText('Surplus number is required')
    ).not.toBeInTheDocument();
    expect(createSurplusMock).not.toHaveBeenCalled();
  });

  it('does not reveal errors on unchanged row fields when another field changes', async () => {
    const user = userEvent.setup();
    setup();
    await fillMetadata(user);
    const product = screen.getByRole('combobox', { name: 'Product for row 1' });
    const quantity = screen.getByRole('textbox', {
      name: 'Quantity for row 1',
    });
    const unitCost = screen.getByRole('textbox', {
      name: 'Unit price for row 1',
    });

    await user.click(product);
    await user.click(quantity);
    await user.type(unitCost, '5');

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
    expect(createSurplusMock).not.toHaveBeenCalled();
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
    expect(createSurplusMock).not.toHaveBeenCalled();
  });

  it('blocks completion for an incomplete extra row and allows it after that row is cleared', async () => {
    const user = userEvent.setup();
    createSurplusMock.mockResolvedValue({ ok: true, data: savedSurplus });
    setup();
    await fillMetadata(user);
    await addCompleteEntry(user);
    await user.click(
      screen.getByRole('button', { name: '+ Add another product' })
    );
    const comment = screen.getByLabelText('Comment for row 2');
    await user.type(comment, 'A');
    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Finalize surplus' })
      ).getByRole('button', { name: 'Finalize surplus' })
    );

    expect(
      screen.getByRole('textbox', { name: 'Quantity for row 2' })
    ).toHaveAccessibleDescription('Quantity is required');
    expect(screen.getByText('Select a product')).toBeVisible();
    expect(createSurplusMock).not.toHaveBeenCalled();

    await user.clear(comment);
    expect(screen.queryByText('Quantity is required')).not.toBeInTheDocument();
    expect(screen.queryByText('Select a product')).not.toBeInTheDocument();
    await user.type(comment, 'B');
    expect(screen.queryByText('Quantity is required')).not.toBeInTheDocument();
    expect(screen.queryByText('Select a product')).not.toBeInTheDocument();
    await user.clear(comment);
    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Finalize surplus' })
      ).getByRole('button', { name: 'Finalize surplus' })
    );

    await waitFor(() =>
      expect(createSurplusMock).toHaveBeenCalledExactlyOnceWith({
        warehouseId: 4,
        surplusNumber: 'SUR-001',
        surplusEntries: [
          {
            productVariantId: 11,
            quantity: 20,
            unitCost: 28,
          },
        ],
        status: SURPLUS_STATUS.COMPLETED,
      })
    );
  });

  it('starts with one empty product row and explains why it cannot be completed', async () => {
    const user = userEvent.setup();
    setup();

    expect(
      screen.getByRole('table', { name: 'Surplus entries' })
    ).toBeVisible();
    expect(
      screen.getByRole('img', { name: 'Product image unavailable' })
    ).toBeVisible();
    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toBeVisible();
    expect(
      screen.getByRole('checkbox', { name: 'Select all surplus entries' })
    ).toBeVisible();
    expect(
      screen.getByRole('checkbox', { name: 'Select surplus entry' })
    ).toBeEnabled();
    expect(
      screen.getByRole('button', { name: 'Finalize surplus' })
    ).toBeEnabled();

    await fillMetadata(user);
    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Finalize surplus' })
      ).getByRole('button', { name: 'Finalize surplus' })
    );

    expect(
      await screen.findByText('Add at least one product before finalizing.')
    ).toBeVisible();
    expect(createSurplusMock).not.toHaveBeenCalled();
  });

  it('keeps unchanged row fields free of errors after an empty completion attempt', async () => {
    const user = userEvent.setup();
    setup();
    await fillMetadata(user);
    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Finalize surplus' })
      ).getByRole('button', { name: 'Finalize surplus' })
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

    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Finalize surplus' })
      ).getByRole('button', { name: 'Finalize surplus' })
    );
    expect(screen.getByText('Quantity is required')).toBeVisible();
    expect(screen.getByText('Unit price is required')).toBeVisible();
    expect(createSurplusMock).not.toHaveBeenCalled();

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

  it('disables deletion of the only blank row and enables it once the row has data', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('button', { name: 'Actions for surplus entry' })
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
      screen.getByRole('button', { name: 'Actions for surplus entry' })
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
      screen.getByRole('button', { name: 'Actions for surplus entry' })
    ).toBeVisible();
    expect(addProduct).toBeDisabled();
    expect(createSurplusMock).not.toHaveBeenCalled();
  });

  it('disables bulk deletion of the only blank row', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(
      screen.getByRole('checkbox', { name: 'Select surplus entry' })
    );

    expect(
      screen.getByRole('checkbox', { name: 'Select all surplus entries' })
    ).toBeChecked();
    const bulkActions = screen.getByRole('complementary', {
      name: 'Surplus entry bulk actions',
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
      screen.getByRole('button', { name: 'Actions for surplus entry' })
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
    expect(
      screen.queryByRole('img', { name: 'Product image unavailable' })
    ).not.toBeInTheDocument();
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
      screen.getByRole('checkbox', { name: 'Select all surplus entries' })
    );
    expect(
      screen.getByRole('checkbox', { name: 'Select Jasmine Rice 5kg' })
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Select surplus entry' })
    ).toBeChecked();
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 3' })
    ).not.toBeInTheDocument();
    expect(createSurplusMock).not.toHaveBeenCalled();
  });

  it('replaces the save actions with a bulk delete action for selected entries', async () => {
    const user = userEvent.setup();
    setup();
    await addCompleteEntry(user);

    await user.click(
      screen.getByRole('checkbox', { name: 'Select Jasmine Rice 5kg' })
    );

    const bulkActions = screen.getByRole('complementary', {
      name: 'Surplus entry bulk actions',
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
    createSurplusMock.mockResolvedValue({ ok: true, data: savedSurplus });
    const { queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');
    await fillMetadata(user);

    await user.click(screen.getByRole('textbox', { name: 'Surplus number' }));
    await user.keyboard('{Enter}');

    await waitFor(() => {
      expect(createSurplusMock).toHaveBeenCalledWith({
        warehouseId: 4,
        surplusNumber: 'SUR-001',
        surplusEntries: [],
        status: SURPLUS_STATUS.DRAFT,
      });
    });
    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith('/warehouse/surpluses/9');
    });
    expect(queryClient.getQueryData(surplusesQueryKeys.detail(9))).toEqual(
      savedSurplus
    );
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: surplusesQueryKeys.list,
    });
    expect(invalidateQueriesSpy).not.toHaveBeenCalledWith({
      queryKey: warehousesQueryKeys.stock(savedSurplus.warehouse.id),
    });
    expect(invalidateQueriesSpy).not.toHaveBeenCalledWith({
      queryKey: warehousesQueryKeys.detail(savedSurplus.warehouse.id),
    });
  });

  it('submits COMPLETED only after confirming completion', async () => {
    const user = userEvent.setup();
    createSurplusMock.mockResolvedValue({
      ok: true,
      data: { ...savedSurplus, status: SURPLUS_STATUS.COMPLETED },
    });
    const { queryClient } = setup();
    const stockPageKeys = [1, 2].map((page) =>
      warehousesQueryKeys.stockPage(savedSurplus.warehouse.id, {
        page,
        size: 10,
      })
    );
    const warehouseDetailKey = warehousesQueryKeys.detail(
      savedSurplus.warehouse.id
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

    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));

    const dialog = screen.getByRole('dialog', { name: 'Finalize surplus' });
    expect(dialog).toBeVisible();
    expect(createSurplusMock).not.toHaveBeenCalled();

    await user.click(
      within(dialog).getByRole('button', { name: 'Finalize surplus' })
    );

    await waitFor(() => {
      expect(createSurplusMock).toHaveBeenCalledWith({
        warehouseId: 4,
        surplusNumber: 'SUR-001',
        surplusEntries: [
          {
            productVariantId: 11,
            quantity: 20,
            unitCost: 28,
          },
        ],
        status: SURPLUS_STATUS.COMPLETED,
      });
    });
    await waitFor(() => {
      expect(mocks.replace).toHaveBeenCalledWith('/warehouse/surpluses/9');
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

  it('can save an empty draft after a failed completion and removal of its entry', async () => {
    const user = userEvent.setup();
    createSurplusMock.mockResolvedValue({ ok: true, data: savedSurplus });
    setup();
    await fillMetadata(user);
    await addCompleteEntry(user);
    const number = screen.getByRole('textbox', { name: /Surplus number/ });
    await user.clear(number);
    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Finalize surplus' })
      ).getByRole('button', { name: 'Finalize surplus' })
    );
    expect(number).toHaveAccessibleDescription('Surplus number is required');
    expect(createSurplusMock).not.toHaveBeenCalled();

    await user.type(number, 'SUR-001');
    await user.click(
      screen.getByRole('checkbox', { name: 'Select Jasmine Rice 5kg' })
    );
    await user.click(
      within(
        screen.getByRole('complementary', {
          name: 'Surplus entry bulk actions',
        })
      ).getByRole('button', { name: 'Delete' })
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(createSurplusMock).toHaveBeenCalledExactlyOnceWith({
        warehouseId: 4,
        surplusNumber: 'SUR-001',
        surplusEntries: [],
        status: SURPLUS_STATUS.DRAFT,
      })
    );
  });

  it('keeps caches and navigation unchanged when saving fails', async () => {
    const user = userEvent.setup();
    createSurplusMock.mockResolvedValue({
      ok: false,
      error: { message: 'Could not save the surplus.', status: 500 },
    });
    const { queryClient } = setup();
    const setQueryDataSpy = vi.spyOn(queryClient, 'setQueryData');
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');
    await fillMetadata(user);

    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(
      await screen.findByText('Could not save the surplus.')
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
    expect(setQueryDataSpy).not.toHaveBeenCalled();
    expect(invalidateQueriesSpy).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('keeps save actions pending until the workflow callback finishes', async () => {
    const user = userEvent.setup();
    createSurplusMock.mockResolvedValue({ ok: true, data: savedSurplus });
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
      screen.getByRole('button', { name: 'Finalize surplus' })
    ).toBeDisabled();
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(addProduct).toBeDisabled();

    await act(async () => invalidation.resolve());

    expect(
      await screen.findByRole('button', { name: 'Save draft' })
    ).toBeEnabled();
    expect(mocks.replace).toHaveBeenCalledWith('/warehouse/surpluses/9');
    expect(addProduct).toBeEnabled();
  });

  it('restores save actions after validation rejects a submission', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('Surplus number is required')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
    expect(createSurplusMock).not.toHaveBeenCalled();
  });

  it('binds INVENTORY_SURPLUS_NUMBER_ALREADY_EXISTS to surplusNumber without a redundant toast', async () => {
    const user = userEvent.setup();
    createSurplusMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message: 'Surplus with this number already exists.',
        code: 'INVENTORY_SURPLUS_NUMBER_ALREADY_EXISTS',
      },
    });
    setup();
    await fillMetadata(user);
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    const surplusNumber = screen.getByRole('textbox', {
      name: /Surplus number/,
    });
    expect(
      await screen.findByText('A surplus with this number already exists')
    ).toBeVisible();
    expect(surplusNumber).toHaveAccessibleDescription(
      'A surplus with this number already exists'
    );
    expect(
      screen.queryByRole('dialog', {
        name: 'A surplus with this number already exists',
      })
    ).not.toBeInTheDocument();
  });

  it('highlights duplicate product rows on INVENTORY_SURPLUS_ENTRY_DUPLICATED_IN_REQUEST without a redundant toast', async () => {
    const user = userEvent.setup();
    createSurplusMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message:
          'The same product variant cannot appear more than once in a surplus.',
        code: 'INVENTORY_SURPLUS_ENTRY_DUPLICATED_IN_REQUEST',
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
      'The same product variant cannot appear more than once in a surplus';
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
});
