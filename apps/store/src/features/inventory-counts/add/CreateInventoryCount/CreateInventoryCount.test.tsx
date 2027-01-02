import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createInventoryCount } from '@/lib/client/api/inventory-counts';
import { getWarehouseStock, getWarehouses } from '@/lib/client/api/warehouses';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { INVENTORY_COUNT_STATUS } from '@/lib/domain/inventory-counts/constants';
import type { InventoryCountDetails } from '@/lib/domain/inventory-counts/types';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import type { WarehouseStatus } from '@/lib/domain/warehouses/types';
import { inventoryCountsQueryKeys } from '@/lib/query/inventory-counts/inventoryCountsQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { CreateInventoryCount } from './CreateInventoryCount';

const mocks = vi.hoisted(() => ({ replace: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mocks.replace }),
}));

vi.mock('@/lib/client/api/warehouses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/warehouses')>(
    '@/lib/client/api/warehouses'
  )),
  getWarehouses: vi.fn(),
  getWarehouseStock: vi.fn(),
}));

vi.mock('@/lib/client/api/inventory-counts', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/inventory-counts')>(
    '@/lib/client/api/inventory-counts'
  )),
  createInventoryCount: vi.fn(),
}));

const getWarehousesMock = vi.mocked(getWarehouses);
const getWarehouseStockMock = vi.mocked(getWarehouseStock);
const createInventoryCountMock = vi.mocked(createInventoryCount);

const createWarehouse = (
  id: number,
  name: string,
  status: WarehouseStatus = WAREHOUSE_STATUS.ACTIVE
) => ({
  id,
  name,
  address: '14 Holovna St',
  comment: '',
  phone: null,
  status,
  totalItemQuantity: 0,
  totalPrice: 0,
});

const mainWarehouse = createWarehouse(1, 'Main Warehouse');
const northWarehouse = createWarehouse(3, 'North Hub');
const draftWarehouse = createWarehouse(4, 'New Depot', WAREHOUSE_STATUS.DRAFT);

const bag = { id: 4, name: 'Bag', status: 'ACTIVE' as const, symbol: 'bag' };

const stockItem = (
  id: number,
  name: string,
  sku: string,
  quantity: number,
  barcode = ''
) => ({
  productVariant: { id, name, sku, barcode },
  unitOfMeasurement: bag,
  quantity,
  totalPrice: 0,
});

const stockByWarehouse: Record<number, ReturnType<typeof stockItem>[]> = {
  [mainWarehouse.id]: [
    stockItem(11, 'Jasmine Rice 5kg', 'GR-1042', 120, '4820019200014'),
    stockItem(12, 'Sunflower Oil 1L', 'OL-0318', 0),
  ],
  [northWarehouse.id]: [stockItem(21, 'Penne Pasta 500g', 'GR-3110', 40)],
};

const createdInventoryCount: InventoryCountDetails = {
  id: 5,
  warehouse: { id: 1, name: 'Main Warehouse', status: 'ACTIVE' },
  inventoryCountNumber: 'INV-001',
  status: INVENTORY_COUNT_STATUS.DRAFT,
  comment: null,
  startedAt: null,
  startedBy: null,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T10:00:00Z',
  updatedBy: 'owner@example.test',
  version: 0,
  inventoryCountEntries: [],
};

const { setup } = prepareStoreSetup({
  component: CreateInventoryCount,
});

type User = ReturnType<typeof userEvent.setup>;

const pickOption = async (user: User, combobox: HTMLElement, name: RegExp) => {
  await user.click(combobox);
  await user.click(await screen.findByRole('option', { name }));
};

const getWarehouse = () => screen.getByRole('combobox', { name: /Warehouse/ });
const getNumber = () => screen.getByRole('textbox', { name: /Count number/ });
const getProduct = (row: number) =>
  screen.getByRole('combobox', { name: `Product for row ${row}` });
const getQuantity = (row: number) =>
  screen.getByRole('textbox', { name: `Counted quantity for row ${row}` });
const addProduct = (user: User) =>
  user.click(screen.getByRole('button', { name: /Add another product/ }));
const saveDraft = (user: User) =>
  user.click(screen.getByRole('button', { name: 'Save draft' }));

const fillInventoryCount = async (user: User) => {
  await pickOption(user, getWarehouse(), /Main Warehouse/);
  await user.type(getNumber(), ' INV-001 ');
  await pickOption(user, getProduct(1), /Jasmine Rice 5kg/);
  await user.type(getQuantity(1), '118');
};

describe('CreateInventoryCount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getWarehousesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [mainWarehouse, northWarehouse, draftWarehouse],
        page: { number: 0, size: 100, totalElements: 3, totalPages: 1 },
      },
    });
    getWarehouseStockMock.mockImplementation(async (warehouseId) => {
      const content = stockByWarehouse[Number(warehouseId)] ?? [];
      return {
        ok: true,
        data: {
          content,
          page: {
            number: 0,
            size: 100,
            totalElements: content.length,
            totalPages: 1,
          },
        },
      };
    });
    createInventoryCountMock.mockResolvedValue({
      ok: true,
      data: createdInventoryCount,
    });
  });

  it('asks for an active warehouse before products can be picked', async () => {
    const user = userEvent.setup();
    setup();

    expect(
      screen.getByRole('heading', { name: 'Create inventory count' })
    ).toBeVisible();
    expect(getProduct(1)).toBeDisabled();
    expect(getProduct(1)).toHaveAttribute(
      'placeholder',
      'Select a warehouse first'
    );

    await user.click(getWarehouse());
    expect(
      await screen.findByRole('option', { name: /New Depot/ })
    ).toHaveAttribute('aria-disabled', 'true');
    expect(getWarehouseStockMock).not.toHaveBeenCalled();
  });

  it('lists stock lines, including empty ones, and accepts more than in stock', async () => {
    const user = userEvent.setup();
    setup();
    await pickOption(user, getWarehouse(), /Main Warehouse/);
    await pickOption(user, getProduct(1), /Jasmine Rice 5kg/);

    const row = getProduct(1).closest('tr') as HTMLElement;
    expect(within(row).getByText('4820019200014')).toBeVisible();
    expect(within(row).getByText('Bag (bag)')).toBeVisible();
    expect(within(row).getByText('120')).toBeVisible();

    await user.type(getQuantity(1), '121');
    await user.tab();
    expect(getQuantity(1)).not.toHaveAttribute('aria-invalid', 'true');

    await addProduct(user);
    await user.click(getProduct(2));
    expect(
      await screen.findByRole('option', { name: /Jasmine Rice/ })
    ).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('option', { name: /Sunflower Oil/ }));
    expect(getProduct(2)).toHaveValue('Sunflower Oil 1L · OL-0318');
  });

  it('keeps the products when a warehouse change is cancelled and removes them when confirmed', async () => {
    const user = userEvent.setup();
    setup();
    await pickOption(user, getWarehouse(), /Main Warehouse/);
    await pickOption(user, getProduct(1), /Jasmine Rice 5kg/);
    await pickOption(user, getWarehouse(), /North Hub/);

    const dialog = await screen.findByRole('dialog', {
      name: 'Change warehouse?',
    });
    expect(dialog).toHaveTextContent(
      'Switching to North Hub will remove the products from this inventory count.'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(getWarehouse()).toHaveValue('Main Warehouse');
    expect(getProduct(1)).toHaveValue('Jasmine Rice 5kg · GR-1042');
    await waitFor(() => expect(getWarehouse()).toHaveFocus());

    await pickOption(user, getWarehouse(), /North Hub/);
    await user.click(
      await screen.findByRole('button', { name: 'Change and remove products' })
    );
    expect(getWarehouse()).toHaveValue('North Hub');
    expect(getProduct(1)).toHaveValue('');
    await pickOption(user, getProduct(1), /Penne Pasta/);
    expect(getProduct(1)).toHaveValue('Penne Pasta 500g · GR-3110');
  });

  it('creates a draft, refreshes the list, and returns to it', async () => {
    const user = userEvent.setup();
    const { queryClient } = setup();
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');
    await fillInventoryCount(user);

    await user.click(getNumber());
    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(mocks.replace).toHaveBeenCalledWith('/warehouse/inventory-counts')
    );
    expect(createInventoryCountMock).toHaveBeenCalledExactlyOnceWith({
      warehouseId: 1,
      inventoryCountNumber: 'INV-001',
      status: INVENTORY_COUNT_STATUS.DRAFT,
      inventoryCountEntries: [{ productVariantId: 11, actualQuantity: 118 }],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: inventoryCountsQueryKeys.list,
    });
    expect(
      await screen.findByText('Inventory count draft created.')
    ).toBeVisible();
  });

  it('creates a draft without products', async () => {
    const user = userEvent.setup();
    setup();
    await pickOption(user, getWarehouse(), /Main Warehouse/);
    await user.type(getNumber(), 'INV-001');
    await saveDraft(user);

    await waitFor(() =>
      expect(createInventoryCountMock).toHaveBeenCalledExactlyOnceWith({
        warehouseId: 1,
        inventoryCountNumber: 'INV-001',
        status: INVENTORY_COUNT_STATUS.DRAFT,
        inventoryCountEntries: [],
      })
    );
  });

  it('requires a warehouse and a number but saves an uncounted product', async () => {
    const user = userEvent.setup();
    setup();
    await saveDraft(user);

    await waitFor(() => expect(getWarehouse()).toHaveFocus());
    expect(createInventoryCountMock).not.toHaveBeenCalled();
    expect(getWarehouse()).toHaveAccessibleDescription('Select a warehouse');
    expect(getNumber()).toHaveAccessibleDescription('Count number is required');

    await pickOption(user, getWarehouse(), /Main Warehouse/);
    await user.type(getNumber(), 'INV-001');
    await pickOption(user, getProduct(1), /Jasmine Rice/);
    await saveDraft(user);

    await waitFor(() =>
      expect(createInventoryCountMock).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({
          inventoryCountEntries: [{ productVariantId: 11 }],
        })
      )
    );
  });

  it('shows a taken number on the field and keeps the entered values', async () => {
    const user = userEvent.setup();
    createInventoryCountMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: API_ERROR_CODES.INVENTORY_COUNT_NUMBER_ALREADY_EXISTS,
        message: 'Inventory count with this number already exists.',
      },
    });
    setup();
    await fillInventoryCount(user);
    await saveDraft(user);

    await waitFor(() => expect(getNumber()).toHaveFocus());
    expect(getNumber()).toHaveAccessibleDescription(
      'An inventory count with this number already exists'
    );
    expect(getQuantity(1)).toHaveValue('118');
    expect(mocks.replace).not.toHaveBeenCalled();

    await user.type(getNumber(), '-2');
    expect(getNumber()).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('shows errors without a field in a toast', async () => {
    const user = userEvent.setup();
    createInventoryCountMock.mockResolvedValue({
      ok: false,
      error: {
        status: 409,
        code: 'INVENTORY_COUNT_PRODUCT_VARIANT_NOT_IN_STOCK',
        message: 'A product has no stock record at this warehouse.',
      },
    });
    setup();
    await fillInventoryCount(user);
    await saveDraft(user);

    expect(
      await screen.findByText(
        'A product has no stock record at this warehouse.'
      )
    ).toBeVisible();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('shows a rejected row error on its product', async () => {
    const user = userEvent.setup();
    createInventoryCountMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        code: API_ERROR_CODES.VALIDATION_ERROR,
        message: 'Bad Request',
        details: {
          'inventoryCountEntries[0].actualQuantity': { code: 'UNKNOWN' },
        },
      },
    });
    setup();
    await fillInventoryCount(user);
    await saveDraft(user);

    await waitFor(() => expect(getQuantity(1)).toHaveFocus());
    expect(getQuantity(1)).toHaveAccessibleDescription(
      'This field needs attention.'
    );
  });
});
