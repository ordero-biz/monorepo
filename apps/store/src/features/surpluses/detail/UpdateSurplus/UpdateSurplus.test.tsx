import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getProductVariants } from '@/lib/client/api/products';
import { updateSurplus } from '@/lib/client/api/surpluses';
import { getUnitsOfMeasurement } from '@/lib/client/api/units-of-measurement';
import { getWarehouses } from '@/lib/client/api/warehouses';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import type { SurplusDetails } from '@/lib/domain/surpluses/types';
import { surplusesQueryKeys } from '@/lib/query/surpluses/surplusesQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { UpdateSurplus } from './UpdateSurplus';

vi.mock('@/lib/client/api/surpluses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/surpluses')>(
    '@/lib/client/api/surpluses'
  )),
  updateSurplus: vi.fn(),
}));

vi.mock('@/lib/client/api/warehouses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/warehouses')>(
    '@/lib/client/api/warehouses'
  )),
  getWarehouses: vi.fn(),
}));
const getWarehousesMock = vi.mocked(getWarehouses);

vi.mock('@/lib/client/api/products', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/products')>(
    '@/lib/client/api/products'
  )),
  getProductVariants: vi.fn(),
}));
const getProductVariantsMock = vi.mocked(getProductVariants);

vi.mock('@/lib/client/api/units-of-measurement', async () => ({
  ...(await vi.importActual<
    typeof import('@/lib/client/api/units-of-measurement')
  >('@/lib/client/api/units-of-measurement')),
  getUnitsOfMeasurement: vi.fn(),
}));
const getUnitsOfMeasurementMock = vi.mocked(getUnitsOfMeasurement);

const updateSurplusMock = vi.mocked(updateSurplus);
const savedSurplus: SurplusDetails = {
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
  warehouse: { id: 4, name: 'Main Warehouse', status: 'ACTIVE' },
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

const { setup } = prepareStoreSetup({
  component: UpdateSurplus,
  props: { surplus: savedSurplus },
});

describe('UpdateSurplus', () => {
  beforeEach(() => {
    updateSurplusMock.mockReset();
    getWarehousesMock.mockReset();
    getProductVariantsMock.mockReset();
    getUnitsOfMeasurementMock.mockReset();
  });
  it('restores one clean empty row after deleting the last saved product', async () => {
    const user = userEvent.setup();
    updateSurplusMock.mockResolvedValue({ ok: true, data: savedSurplus });
    setup({
      surplus: {
        ...savedSurplus,
        surplusEntries: [{ ...savedSurplus.surplusEntries[0], quantity: 0 }],
      },
    });
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 2' })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(
      screen.getByRole('textbox', { name: 'Quantity for row 1' })
    ).toHaveAccessibleDescription('Quantity must be greater than 0');

    await user.click(
      screen.getByRole('button', { name: 'Actions for Jasmine Rice 5kg' })
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));

    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toHaveValue('');
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 2' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Quantity must be greater than 0')
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '+ Add another product' })
    ).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(updateSurplusMock).toHaveBeenCalledExactlyOnceWith({
        surplusId: savedSurplus.id,
        expectedVersion: savedSurplus.version,
        surplusEntries: [],
      })
    );
  });

  it('does not move a deleted row error onto the next row', async () => {
    const user = userEvent.setup();
    setup({
      surplus: {
        ...savedSurplus,
        surplusEntries: [
          { ...savedSurplus.surplusEntries[0], quantity: 0 },
          {
            ...savedSurplus.surplusEntries[0],
            id: 18,
            productVariant: {
              barcode: '',
              id: 12,
              name: 'Brown Rice',
              sku: 'BROWN',
            },
            quantity: 3,
          },
        ],
      },
    });
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(
      screen.getByRole('textbox', { name: 'Quantity for row 1' })
    ).toHaveAccessibleDescription('Quantity must be greater than 0');
    await user.click(
      screen.getByRole('button', { name: 'Actions for Jasmine Rice 5kg' })
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));

    await waitFor(() =>
      expect(
        screen.getByRole('combobox', { name: 'Product for row 1' })
      ).toHaveValue('Brown Rice · BROWN')
    );
    expect(
      screen.getByRole('textbox', { name: 'Quantity for row 1' })
    ).toHaveValue('3');
    expect(
      screen.getByRole('textbox', { name: 'Quantity for row 1' })
    ).not.toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.queryByText('Quantity must be greater than 0')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 2' })
    ).not.toBeInTheDocument();
    expect(updateSurplusMock).not.toHaveBeenCalled();
  });

  it('keeps validation on a surviving invalid row after deleting an earlier row', async () => {
    const user = userEvent.setup();
    setup({
      surplus: {
        ...savedSurplus,
        surplusEntries: [
          savedSurplus.surplusEntries[0],
          {
            ...savedSurplus.surplusEntries[0],
            id: 18,
            productVariant: {
              barcode: '',
              id: 12,
              name: 'Brown Rice',
              sku: 'BROWN',
            },
            quantity: 0,
          },
        ],
      },
    });
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(
      screen.getByRole('textbox', { name: 'Quantity for row 2' })
    ).toHaveAccessibleDescription('Quantity must be greater than 0');
    await user.click(
      screen.getByRole('button', { name: 'Actions for Jasmine Rice 5kg' })
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    await waitFor(() =>
      expect(
        screen.getByRole('combobox', { name: 'Product for row 1' })
      ).toHaveValue('Brown Rice · BROWN')
    );
    expect(
      screen.getByRole('textbox', { name: 'Quantity for row 1' })
    ).toHaveAccessibleDescription('Quantity must be greater than 0');
    expect(
      screen.queryByRole('textbox', { name: 'Quantity for row 2' })
    ).not.toBeInTheDocument();
  });

  it('deletes nonadjacent selected rows and saves edits to the surviving row', async () => {
    const user = userEvent.setup();
    updateSurplusMock.mockResolvedValue({ ok: true, data: savedSurplus });
    setup({
      surplus: {
        ...savedSurplus,
        surplusEntries: [
          savedSurplus.surplusEntries[0],
          {
            ...savedSurplus.surplusEntries[0],
            id: 18,
            productVariant: {
              barcode: '',
              id: 12,
              name: 'Brown Rice',
              sku: 'BROWN',
            },
            quantity: 3,
          },
          {
            ...savedSurplus.surplusEntries[0],
            id: 19,
            productVariant: {
              barcode: '',
              id: 13,
              name: 'Basmati Rice',
              sku: 'BASMATI',
            },
            quantity: 5,
          },
        ],
      },
    });
    await user.click(
      screen.getByRole('checkbox', { name: 'Select Jasmine Rice 5kg' })
    );
    await user.click(
      screen.getByRole('checkbox', { name: 'Select Basmati Rice' })
    );
    const bulkActions = screen.getByRole('complementary', {
      name: 'Surplus entry bulk actions',
    });
    expect(within(bulkActions).getByText('2 selected')).toBeVisible();
    await user.click(
      within(bulkActions).getByRole('button', { name: 'Delete' })
    );

    await waitFor(() =>
      expect(
        screen.queryByRole('complementary', {
          name: 'Surplus entry bulk actions',
        })
      ).not.toBeInTheDocument()
    );
    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toHaveValue('Brown Rice · BROWN');
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 2' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 3' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('checkbox', { name: 'Select Brown Rice' })
    ).not.toBeChecked();
    const quantity = screen.getByRole('textbox', {
      name: 'Quantity for row 1',
    });
    await user.clear(quantity);
    await user.type(quantity, '7');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(updateSurplusMock).toHaveBeenCalledWith({
      surplusId: 9,
      expectedVersion: 1,
      surplusEntries: [
        {
          productVariantId: 12,
          unitOfMeasurementId: 2,
          quantity: 7,
          unitCost: 28,
          comment: null,
        },
      ],
    });
  });

  it('maps warehouseId errors to the object field and submits only its ID after correction', async () => {
    const user = userEvent.setup();
    const nextWarehouse = {
      id: 8,
      name: 'New warehouse',
      status: 'ACTIVE' as const,
    };
    getWarehousesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [
          {
            ...nextWarehouse,
            address: null,
            comment: '',
            phone: null,
            totalItemQuantity: 0,
            totalPrice: 0,
          },
        ],
        page: { number: 0, size: 100, totalElements: 1, totalPages: 1 },
      },
    });
    updateSurplusMock
      .mockResolvedValueOnce({
        ok: false,
        error: {
          status: 400,
          message: 'Invalid warehouse',
          fieldErrors: { warehouseId: 'Warehouse is unavailable' },
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          ...savedSurplus,
          warehouse: nextWarehouse,
          surplusNumber: 'SUR-002',
          version: 2,
        },
      });
    setup();
    const warehouse = screen.getByRole('combobox', { name: /Warehouse/ });
    expect(warehouse).toHaveValue('Main Warehouse');
    expect(getWarehousesMock).not.toHaveBeenCalled();
    const number = screen.getByRole('textbox', { name: /Surplus number/ });
    await user.clear(number);
    await user.type(number, 'SUR-002');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Warehouse is unavailable')).toBeVisible();
    expect(warehouse).toHaveAccessibleDescription('Warehouse is unavailable');
    await user.click(warehouse);
    await user.clear(warehouse);
    await user.click(
      await screen.findByRole('option', { name: 'New warehouse' })
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(updateSurplusMock).toHaveBeenLastCalledWith({
        surplusId: 9,
        expectedVersion: 1,
        warehouseId: 8,
        surplusNumber: 'SUR-002',
      })
    );
    await waitFor(() =>
      expect(
        screen.queryByText('Warehouse is unavailable')
      ).not.toBeInTheDocument()
    );
  });

  it.each([
    'surplusEntries.0',
    'surplusEntries[0]',
  ])('maps %s errors to the submitted product after omitting a blank row', async (errorPath) => {
    const user = userEvent.setup();
    const emptyOptions = {
      ok: true as const,
      data: {
        content: [],
        page: { number: 0, size: 100, totalElements: 0, totalPages: 0 },
      },
    };
    getProductVariantsMock.mockResolvedValue(emptyOptions);
    getUnitsOfMeasurementMock.mockResolvedValue(emptyOptions);
    updateSurplusMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Invalid surplus entries',
        fieldErrors: {
          [`${errorPath}.quantity`]: 'Quantity is unavailable',
          [`${errorPath}.productVariantId`]: 'Product is unavailable',
          [`${errorPath}.unitOfMeasurementId`]: 'Unit is unavailable',
        },
      },
    });
    const { surplus } = setup({
      surplus: {
        ...savedSurplus,
        surplusEntries: [
          savedSurplus.surplusEntries[0],
          { ...savedSurplus.surplusEntries[0], id: 18 },
        ],
      },
    });

    await user.clear(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    );
    await user.clear(screen.getByRole('combobox', { name: 'Unit for row 1' }));
    await user.clear(
      screen.getByRole('textbox', { name: 'Quantity for row 1' })
    );
    await user.clear(
      screen.getByRole('textbox', { name: 'Unit price for row 1' })
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() =>
      expect(updateSurplusMock).toHaveBeenCalledExactlyOnceWith({
        surplusId: surplus?.id,
        expectedVersion: surplus?.version,
        surplusEntries: [
          {
            productVariantId: 11,
            unitOfMeasurementId: 2,
            quantity: 20,
            unitCost: 28,
            comment: null,
          },
        ],
      })
    );
    await waitFor(() =>
      expect(
        screen.getByRole('textbox', { name: 'Quantity for row 2' })
      ).toHaveAccessibleDescription('Quantity is unavailable')
    );
    expect(
      screen.getByRole('combobox', { name: 'Product for row 2' })
    ).toHaveAccessibleDescription('Product is unavailable');
    expect(
      screen.getByRole('combobox', { name: 'Unit for row 2' })
    ).toHaveAccessibleDescription('Unit is unavailable');
    expect(
      screen.getByRole('textbox', { name: 'Quantity for row 1' })
    ).toHaveAccessibleDescription('');
    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toHaveAccessibleDescription('');
    expect(
      screen.getByRole('combobox', { name: 'Unit for row 1' })
    ).toHaveAccessibleDescription('');
  });

  it('requires a warehouse after clearing the saved selection', async () => {
    const user = userEvent.setup();
    getWarehousesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { number: 0, size: 100, totalElements: 0, totalPages: 0 },
      },
    });
    setup();
    await user.clear(screen.getByRole('combobox', { name: /Warehouse/ }));
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Select a warehouse')).toBeVisible();
    expect(updateSurplusMock).not.toHaveBeenCalled();
  });

  it.each([
    'surplusEntries.0.productVariantId',
    'surplusEntries[0].productVariantId',
  ])('maps %s errors and serializes a replacement without stale SKU metadata', async (errorPath) => {
    const user = userEvent.setup();
    getProductVariantsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [
          {
            id: 12,
            name: 'Other rice',
            sku: '',
            description: '',
            barcode: '',
            unitOfMeasurement: {
              id: 2,
              name: 'Bag',
              symbol: 'bag',
              status: 'ACTIVE',
            },
            createdAt: '',
            status: 'ACTIVE',
            product: { id: 1, name: 'Jasmine Rice' },
          },
        ],
        page: { number: 0, size: 100, totalElements: 1, totalPages: 1 },
      },
    });
    updateSurplusMock
      .mockResolvedValueOnce({
        ok: false,
        error: {
          status: 400,
          message: 'Invalid product',
          fieldErrors: { [errorPath]: 'Product is unavailable' },
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { ...savedSurplus, version: 2 },
      });
    setup();
    const product = screen.getByRole('combobox', { name: 'Product for row 1' });
    expect(product).toHaveValue('Jasmine Rice 5kg · RICE-5KG');
    expect(getProductVariantsMock).not.toHaveBeenCalled();
    const quantity = screen.getByRole('textbox', {
      name: 'Quantity for row 1',
    });
    await user.clear(quantity);
    await user.type(quantity, '25');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Product is unavailable')).toBeVisible();
    expect(product).toHaveAccessibleDescription('Product is unavailable');
    await user.click(product);
    await user.clear(product);
    await user.click(await screen.findByRole('option', { name: 'Other rice' }));
    expect(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    ).toHaveValue('Other rice');
    expect(
      screen.getByRole('checkbox', { name: 'Select Other rice' })
    ).toBeVisible();
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 3' })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(updateSurplusMock).toHaveBeenLastCalledWith({
        surplusId: 9,
        expectedVersion: 1,
        surplusEntries: [
          {
            productVariantId: 12,
            unitOfMeasurementId: 2,
            quantity: 25,
            unitCost: 28,
            comment: null,
          },
        ],
      })
    );
    await waitFor(() =>
      expect(
        screen.queryByText('Product is unavailable')
      ).not.toBeInTheDocument()
    );
  });

  it('adds a blank row manually after selecting a product in the last row', async () => {
    const user = userEvent.setup();
    getProductVariantsMock.mockResolvedValue({
      ok: true,
      data: {
        content: [
          {
            id: 12,
            name: 'Other rice',
            sku: '',
            description: '',
            barcode: '',
            unitOfMeasurement: {
              id: 2,
              name: 'Bag',
              symbol: 'bag',
              status: 'ACTIVE',
            },
            createdAt: '',
            status: 'ACTIVE',
            product: { id: 1, name: 'Jasmine Rice' },
          },
        ],
        page: { number: 0, size: 100, totalElements: 1, totalPages: 1 },
      },
    });
    setup();
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 2' })
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: '+ Add another product' })
    );
    await user.click(
      screen.getByRole('combobox', { name: 'Product for row 2' })
    );
    await user.click(await screen.findByRole('option', { name: 'Other rice' }));
    expect(
      screen.getByRole('combobox', { name: 'Product for row 2' })
    ).toHaveValue('Other rice');
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 3' })
    ).not.toBeInTheDocument();
    const addProduct = screen.getByRole('button', {
      name: '+ Add another product',
    });
    expect(addProduct).toBeEnabled();
    await user.click(addProduct);
    expect(
      screen.getByRole('combobox', { name: 'Product for row 3' })
    ).toHaveValue('');
    expect(addProduct).toBeDisabled();
    expect(
      screen.queryByRole('combobox', { name: 'Product for row 4' })
    ).not.toBeInTheDocument();
    await user.clear(
      screen.getByRole('combobox', { name: 'Product for row 1' })
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Select a product')).toBeVisible();
    expect(updateSurplusMock).not.toHaveBeenCalled();
  });

  it.each([
    'surplusEntries.0.unitOfMeasurementId',
    'surplusEntries[0].unitOfMeasurementId',
  ])('maps %s errors and serializes a replacement without stale symbol metadata', async (errorPath) => {
    const user = userEvent.setup();
    getUnitsOfMeasurementMock.mockResolvedValue({
      ok: true,
      data: {
        content: [{ id: 3, name: 'Piece', symbol: null, status: 'ACTIVE' }],
        page: { number: 0, size: 100, totalElements: 1, totalPages: 1 },
      },
    });
    updateSurplusMock
      .mockResolvedValueOnce({
        ok: false,
        error: {
          status: 400,
          message: 'Invalid unit',
          fieldErrors: { [errorPath]: 'Unit is unavailable' },
        },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { ...savedSurplus, version: 2 },
      });
    setup();
    const unit = screen.getByRole('combobox', { name: 'Unit for row 1' });
    expect(unit).toHaveValue('Bag (bag)');
    expect(getUnitsOfMeasurementMock).not.toHaveBeenCalled();
    const quantity = screen.getByRole('textbox', {
      name: 'Quantity for row 1',
    });
    await user.clear(quantity);
    await user.type(quantity, '25');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Unit is unavailable')).toBeVisible();
    expect(unit).toHaveAccessibleDescription('Unit is unavailable');
    await user.click(unit);
    await user.clear(unit);
    await user.click(await screen.findByRole('option', { name: 'Piece' }));
    expect(
      screen.getByRole('combobox', { name: 'Unit for row 1' })
    ).toHaveValue('Piece');
    expect(
      screen.queryByRole('combobox', { name: 'Unit for row 3' })
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(updateSurplusMock).toHaveBeenLastCalledWith({
        surplusId: 9,
        expectedVersion: 1,
        surplusEntries: [
          {
            productVariantId: 11,
            unitOfMeasurementId: 3,
            quantity: 25,
            unitCost: 28,
            comment: null,
          },
        ],
      })
    );
    await waitFor(() =>
      expect(screen.queryByText('Unit is unavailable')).not.toBeInTheDocument()
    );
  });

  it('requires a unit after clearing it from a populated entry', async () => {
    const user = userEvent.setup();
    setup();
    await user.clear(screen.getByRole('combobox', { name: 'Unit for row 1' }));
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText('Select a unit')).toBeVisible();
    expect(updateSurplusMock).not.toHaveBeenCalled();
  });

  it('resets blur history after saving a draft with unchanged row IDs', async () => {
    const user = userEvent.setup();
    updateSurplusMock.mockResolvedValue({
      ok: true,
      data: {
        ...savedSurplus,
        version: 2,
        surplusEntries: [{ ...savedSurplus.surplusEntries[0], quantity: 3 }],
      },
    });
    setup();
    const quantity = () => screen.getByLabelText('Quantity for row 1');
    await user.clear(quantity());
    await user.type(quantity(), '3');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await screen.findByText('Surplus draft saved.');
    await user.clear(quantity());
    expect(quantity()).not.toHaveAttribute('aria-invalid', 'true');
    await user.tab();
    expect(quantity()).toHaveAccessibleDescription('Quantity is required');
  });

  it('keeps a server error on its product when an earlier row is removed', async () => {
    const user = userEvent.setup();
    updateSurplusMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 400,
        message: 'Check prices',
        fieldErrors: { 'surplusEntries.1.unitCost': 'Recheck this cost' },
      },
    });
    setup({
      surplus: {
        ...savedSurplus,
        surplusEntries: [
          savedSurplus.surplusEntries[0],
          {
            ...savedSurplus.surplusEntries[0],
            id: 18,
            productVariant: {
              ...savedSurplus.surplusEntries[0].productVariant,
              id: 12,
              name: 'Beans',
            },
          },
        ],
      },
    });
    await user.type(screen.getByLabelText('Comment for row 2'), 'A');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(screen.getByLabelText('Unit price for row 2')).toHaveFocus()
    );
    await user.click(
      screen.getByRole('button', { name: 'Actions for Jasmine Rice 5kg' })
    );
    await user.click(await screen.findByRole('menuitem', { name: 'Delete' }));
    expect(
      screen.getByLabelText('Unit price for row 1')
    ).toHaveAccessibleDescription('Recheck this cost');
    expect(
      screen.getByText('1 product needs attention. First error in row 1.')
    ).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Go to first product error' })
    );
    await waitFor(() =>
      expect(screen.getByLabelText('Unit price for row 1')).toHaveFocus()
    );
  });

  it('saves edits to an existing draft with its version and full entry list', async () => {
    const user = userEvent.setup();
    const updatedSurplus = {
      ...savedSurplus,

      totalPrice: 700,
      version: 2,
      surplusEntries: savedSurplus.surplusEntries.map((entry) => ({
        ...entry,
        quantity: 25,
      })),
    };
    updateSurplusMock.mockResolvedValue({
      ok: true,
      data: updatedSurplus,
    });
    const { queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await user.clear(
      screen.getByRole('textbox', { name: 'Quantity for row 1' })
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Quantity for row 1' }),
      '25'
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() => {
      expect(updateSurplusMock).toHaveBeenCalledWith({
        surplusId: 9,
        expectedVersion: 1,
        surplusEntries: [
          {
            productVariantId: 11,
            unitOfMeasurementId: 2,
            quantity: 25,
            unitCost: 28,
            comment: null,
          },
        ],
      });
    });
    expect(screen.getByText('Draft')).toBeVisible();
    expect(screen.queryByText('Status')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Save draft' })).toBeEnabled();
    });
    expect(queryClient.getQueryData(surplusesQueryKeys.detail(9))).toEqual(
      updatedSurplus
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

  it('finalizes the current draft after confirmation and updates its cache', async () => {
    const completedSurplus = {
      ...savedSurplus,
      status: SURPLUS_STATUS.COMPLETED,
      version: 2,
    };
    updateSurplusMock.mockResolvedValue({ ok: true, data: completedSurplus });
    const user = userEvent.setup();
    const { queryClient } = setup();
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    const stockPageKeys = [1, 2].map((page) =>
      warehousesQueryKeys.stockPage(completedSurplus.warehouse.id, {
        page,
        size: 10,
      })
    );
    const warehouseDetailKey = warehousesQueryKeys.detail(
      completedSurplus.warehouse.id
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

    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    expect(updateSurplusMock).not.toHaveBeenCalled();
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Finalize surplus' })
      ).getByRole('button', { name: 'Finalize surplus' })
    );

    await waitFor(() =>
      expect(queryClient.getQueryData(surplusesQueryKeys.detail(9))).toEqual(
        completedSurplus
      )
    );
    expect(updateSurplusMock).toHaveBeenCalledWith({
      surplusId: 9,
      expectedVersion: 1,
      status: SURPLUS_STATUS.COMPLETED,
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: surplusesQueryKeys.list,
    });
    expect(invalidateQueriesSpy).toHaveBeenCalledWith({
      queryKey: warehousesQueryKeys.stock(completedSurplus.warehouse.id),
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

  it('shows a draft status explanation that disappears once finalized', async () => {
    const completedSurplus = {
      ...savedSurplus,
      status: SURPLUS_STATUS.COMPLETED,
      version: 2,
    };
    updateSurplusMock.mockResolvedValue({ ok: true, data: completedSurplus });
    const user = userEvent.setup();
    setup();

    expect(screen.getByRole('note')).toHaveTextContent(
      'Draft. Stock has not been added to the warehouse yet. You can edit all details or delete this draft until you finalize it.'
    );

    await user.click(screen.getByRole('button', { name: 'Finalize surplus' }));
    await user.click(
      within(
        screen.getByRole('dialog', { name: 'Finalize surplus' })
      ).getByRole('button', { name: 'Finalize surplus' })
    );

    await waitFor(() =>
      expect(screen.queryByRole('note')).not.toBeInTheDocument()
    );
  });

  it('invalidates only the detail query when an update conflicts', async () => {
    updateSurplusMock.mockResolvedValue({
      ok: false,
      error: { status: 409, message: 'Surplus was changed by another user.' },
    });
    const user = userEvent.setup();
    const { queryClient } = setup();
    queryClient.setQueryData(surplusesQueryKeys.detail(9), savedSurplus);
    const invalidateQueriesSpy = vi.spyOn(queryClient, 'invalidateQueries');

    await user.type(
      screen.getByRole('textbox', { name: 'Surplus number' }),
      '-edited'
    );
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    expect(
      await screen.findByText('Surplus was changed by another user.')
    ).toBeVisible();
    expect(queryClient.getQueryData(surplusesQueryKeys.detail(9))).toEqual(
      savedSurplus
    );
    expect(invalidateQueriesSpy).toHaveBeenCalledExactlyOnceWith({
      queryKey: surplusesQueryKeys.detail(9),
      exact: true,
    });
  });
});
