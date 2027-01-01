import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createLoss } from '@/lib/client/api/losses';
import { getWarehouseStock, getWarehouses } from '@/lib/client/api/warehouses';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossDetails } from '@/lib/domain/losses/types';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { lossesQueryKeys } from '@/lib/query/losses/lossesQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { CreateLoss } from './CreateLoss';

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

vi.mock('@/lib/client/api/losses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/losses')>(
    '@/lib/client/api/losses'
  )),
  createLoss: vi.fn(),
}));

const getWarehousesMock = vi.mocked(getWarehouses);
const getWarehouseStockMock = vi.mocked(getWarehouseStock);
const createLossMock = vi.mocked(createLoss);

const createWarehouse = (id: number, name: string) => ({
  id,
  name,
  address: '14 Holovna St',
  comment: '',
  phone: null,
  status: WAREHOUSE_STATUS.ACTIVE,
  totalItemQuantity: 0,
  totalPrice: 0,
});

const mainWarehouse = createWarehouse(1, 'Main Warehouse');
const northWarehouse = createWarehouse(3, 'North Hub');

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
    stockItem(12, 'Sunflower Oil 1L', 'OL-0318', 80),
  ],
  [northWarehouse.id]: [stockItem(21, 'Penne Pasta 500g', 'GR-3110', 40)],
};

const createdLoss = (status: LossDetails['status']): LossDetails => ({
  id: 5,
  warehouse: { id: 1, name: 'Main Warehouse', status: 'ACTIVE' },
  lossNumber: 'LOS-001',
  warehouseTransfer: null,
  type: 'MANUAL',
  status,
  comment: null,
  totalPrice: status === LOSS_STATUS.COMPLETED ? 336 : 0,
  completedAt: null,
  completedBy: null,
  createdAt: '2026-12-05T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-05T10:00:00Z',
  updatedBy: 'owner@example.test',
  lossEntries: [],
  version: 0,
});

const { setup } = prepareStoreSetup({
  component: CreateLoss,
});

type User = ReturnType<typeof userEvent.setup>;

const pickOption = async (user: User, combobox: HTMLElement, name: RegExp) => {
  await user.click(combobox);
  await user.click(await screen.findByRole('option', { name }));
};

const getWarehouse = () => screen.getByRole('combobox', { name: /Warehouse/ });
const getProduct = (row: number) =>
  screen.getByRole('combobox', { name: `Product for row ${row}` });
const getQuantity = (row: number) =>
  screen.getByRole('textbox', { name: `Quantity for row ${row}` });

const fillLoss = async (user: User) => {
  await pickOption(user, getWarehouse(), /Main Warehouse/);
  await user.type(
    screen.getByRole('textbox', { name: /Loss number/ }),
    ' LOS-001 '
  );
  await pickOption(user, getProduct(1), /Jasmine Rice 5kg/);
  await user.type(getQuantity(1), '12');
};

describe('CreateLoss', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getWarehousesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [mainWarehouse, northWarehouse],
        page: { number: 0, size: 100, totalElements: 2, totalPages: 1 },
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
  });

  it('asks for a warehouse before products can be picked', () => {
    setup();

    expect(screen.getByRole('heading', { name: 'Create loss' })).toBeVisible();
    expect(getProduct(1)).toBeDisabled();
    expect(getProduct(1)).toHaveAttribute(
      'placeholder',
      'Select a warehouse first'
    );
    expect(getWarehouseStockMock).not.toHaveBeenCalled();
  });

  it('lists warehouse stock and limits the quantity to the available amount', async () => {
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
    expect(getQuantity(1)).toHaveAccessibleDescription('Only 120 available');
  });

  it('checks the existing quantity against a replacement stock line and can use all available', async () => {
    const user = userEvent.setup();
    setup();
    await fillLoss(user);
    await user.clear(getQuantity(1));
    await user.type(getQuantity(1), '95');
    await user.tab();
    await pickOption(user, getProduct(1), /Sunflower Oil/);
    expect(getQuantity(1)).toHaveAccessibleDescription('Only 80 available');
    const useAll = screen.getByRole('button', {
      name: 'Use all available for row 1',
    });
    await user.click(useAll);
    expect(getQuantity(1)).toHaveValue('80');
    expect(getQuantity(1)).not.toHaveAttribute('aria-invalid', 'true');
    expect(useAll).toBeDisabled();
  });

  it('keeps the current product available and disables it for other rows', async () => {
    const user = userEvent.setup();
    setup();
    await fillLoss(user);
    await user.click(getProduct(1));
    expect(
      await screen.findByRole('option', { name: /Jasmine Rice/ })
    ).not.toHaveAttribute('aria-disabled', 'true');
    await user.keyboard('{Escape}');
    await user.click(
      screen.getByRole('button', { name: /Add another product/ })
    );
    await user.click(getProduct(2));
    expect(
      await screen.findByRole('option', { name: /Jasmine Rice/ })
    ).toHaveAttribute('aria-disabled', 'true');
    expect(
      screen.getByRole('option', { name: /Sunflower Oil/ })
    ).not.toHaveAttribute('aria-disabled', 'true');
  });

  it('preserves the picked product and validation error when cancelling a warehouse change', async () => {
    const user = userEvent.setup();
    setup();
    await pickOption(user, getWarehouse(), /Main Warehouse/);
    await pickOption(user, getProduct(1), /Jasmine Rice 5kg/);

    await user.type(getQuantity(1), '121');
    await user.tab();
    await user.click(
      screen.getByRole('button', { name: /Add another product/ })
    );
    await pickOption(user, getWarehouse(), /North Hub/);
    const dialog = await screen.findByRole('dialog', {
      name: 'Change warehouse?',
    });
    expect(dialog).toHaveTextContent(
      'Switching to North Hub will remove the products from this loss.'
    );

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(getWarehouse()).toHaveValue('Main Warehouse');
    expect(getProduct(1)).toHaveValue('Jasmine Rice 5kg · GR-1042');
    expect(getQuantity(1)).toHaveAccessibleDescription('Only 120 available');
    await waitFor(() => expect(getWarehouse()).toHaveFocus());
  });

  it('replaces all entries and clears their errors and blur history on confirmed warehouse change', async () => {
    const user = userEvent.setup();
    setup();
    await pickOption(user, getWarehouse(), /Main Warehouse/);
    await pickOption(user, getProduct(1), /Jasmine Rice/);
    await user.type(getQuantity(1), '121');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() =>
      expect(getQuantity(1)).toHaveAccessibleDescription('Only 120 available')
    );
    await user.click(
      screen.getByRole('button', { name: /Add another product/ })
    );
    await pickOption(user, getWarehouse(), /North Hub/);
    await user.click(
      await screen.findByRole('button', { name: 'Change and remove products' })
    );
    expect(getWarehouse()).toHaveValue('North Hub');
    expect(getProduct(1)).toHaveValue('');
    expect(
      screen.queryByLabelText('Quantity for row 2')
    ).not.toBeInTheDocument();
    expect(getQuantity(1)).toHaveValue('');
    expect(getQuantity(1)).not.toHaveAttribute('aria-invalid', 'true');
    await pickOption(user, getProduct(1), /Penne Pasta/);
    expect(getQuantity(1)).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('creates a draft, refreshes losses, and opens its detail page', async () => {
    const user = userEvent.setup();
    createLossMock.mockResolvedValue({
      ok: true,
      data: createdLoss(LOSS_STATUS.DRAFT),
    });
    const { queryClient } = setup();
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');
    await fillLoss(user);

    await user.click(screen.getByRole('textbox', { name: 'Loss number' }));
    await user.keyboard('{Enter}');

    await waitFor(() =>
      expect(mocks.replace).toHaveBeenCalledWith('/warehouse/losses/5')
    );
    expect(createLossMock).toHaveBeenCalledExactlyOnceWith({
      warehouseId: 1,
      lossNumber: 'LOS-001',
      status: LOSS_STATUS.DRAFT,
      lossEntries: [{ productVariantId: 11, quantity: 12 }],
    });
    expect(queryClient.getQueryData(lossesQueryKeys.detail(5))).toEqual(
      createdLoss(LOSS_STATUS.DRAFT)
    );
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: lossesQueryKeys.list,
    });
    expect(invalidateQueries).not.toHaveBeenCalledWith({
      queryKey: warehousesQueryKeys.stock(1),
    });
    expect(await screen.findByText('Loss draft created.')).toBeVisible();
  });

  it('finalizes after confirmation and refreshes the warehouse stock', async () => {
    const user = userEvent.setup();
    createLossMock.mockResolvedValue({
      ok: true,
      data: createdLoss(LOSS_STATUS.COMPLETED),
    });
    const { queryClient } = setup();
    const invalidateQueries = vi.spyOn(queryClient, 'invalidateQueries');
    await fillLoss(user);

    await user.click(screen.getByRole('button', { name: 'Finalize loss' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Finalize loss' })).getByRole(
        'button',
        { name: 'Finalize loss' }
      )
    );

    await waitFor(() =>
      expect(mocks.replace).toHaveBeenCalledWith('/warehouse/losses/5')
    );
    expect(createLossMock).toHaveBeenCalledWith(
      expect.objectContaining({ status: LOSS_STATUS.COMPLETED })
    );
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: warehousesQueryKeys.stock(1),
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: warehousesQueryKeys.detail(1),
    });
  });

  it('does not submit a loss with missing required fields', async () => {
    const user = userEvent.setup();
    setup();

    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() => expect(getWarehouse()).toHaveFocus());
    expect(getWarehouse()).toHaveAccessibleDescription('Select a warehouse');
    expect(
      screen.getByRole('textbox', { name: /Loss number/ })
    ).toHaveAccessibleDescription('Loss number is required');
    expect(createLossMock).not.toHaveBeenCalled();
  });

  it('requires a product before finalizing', async () => {
    const user = userEvent.setup();
    setup();
    await pickOption(user, getWarehouse(), /Main Warehouse/);
    await user.type(
      screen.getByRole('textbox', { name: /Loss number/ }),
      'LOS-001'
    );

    await user.click(screen.getByRole('button', { name: 'Finalize loss' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Finalize loss' })).getByRole(
        'button',
        { name: 'Finalize loss' }
      )
    );

    expect(
      await screen.findByText('Add at least one product before finalizing.')
    ).toBeVisible();
    expect(createLossMock).not.toHaveBeenCalled();
  });

  it.each([
    'blur',
    'submit',
  ])('keeps a new quantity and the summary quiet after a prior attempt until %s', async (trigger) => {
    const user = userEvent.setup();
    setup();
    await pickOption(user, getWarehouse(), /Main Warehouse/);
    await pickOption(user, getProduct(1), /Jasmine Rice/);
    const save = screen.getByRole('button', { name: 'Save draft' });
    await user.click(save);
    await waitFor(() =>
      expect(getQuantity(1)).toHaveAccessibleDescription('Quantity is required')
    );
    await user.type(getQuantity(1), '2');
    await user.click(
      screen.getByRole('button', { name: /Add another product/ })
    );
    await pickOption(user, getProduct(2), /Sunflower Oil/);
    const goToError = { name: 'Go to first product error' };
    expect(getQuantity(2)).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('button', goToError)).not.toBeInTheDocument();
    if (trigger === 'blur') {
      await user.click(getQuantity(2));
      await user.tab();
    } else {
      await user.click(save);
    }
    expect(getQuantity(2)).toHaveAccessibleDescription('Quantity is required');
    expect(screen.getByRole('button', goToError)).toBeVisible();
    expect(createLossMock).not.toHaveBeenCalled();
  });

  it('clears the server quantity rejection when only the unit changes', async () => {
    const user = userEvent.setup();
    const rice = stockByWarehouse[mainWarehouse.id][0];
    getWarehouseStockMock.mockResolvedValue({
      ok: true,
      data: {
        content: [
          rice,
          {
            ...rice,
            unitOfMeasurement: { ...bag, id: 5, name: 'Box', symbol: 'box' },
          },
        ],
        page: { number: 0, size: 100, totalElements: 2, totalPages: 1 },
      },
    });
    createLossMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          'lossEntries[0].quantity': { code: 'LOSS_ENTRY_INSUFFICIENT_STOCK' },
        },
      },
    });
    setup();
    await pickOption(user, getWarehouse(), /Main Warehouse/);
    await user.type(
      screen.getByRole('textbox', { name: /Loss number/ }),
      'L-1'
    );
    await pickOption(user, getProduct(1), /Bag/);
    await user.type(getQuantity(1), '12');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    await waitFor(() => expect(getQuantity(1)).toHaveFocus());
    expect(getQuantity(1)).toHaveAccessibleDescription(
      'This field needs attention.'
    );
    await pickOption(user, getProduct(1), /Box/);
    expect(getQuantity(1)).toHaveValue('12');
    expect(getQuantity(1)).not.toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.queryByRole('button', { name: 'Go to first product error' })
    ).not.toBeInTheDocument();
  });

  it('replaces the old stock rejection with current availability and keeps unrelated errors', async () => {
    const user = userEvent.setup();
    createLossMock.mockResolvedValue({
      ok: false,
      error: {
        status: 400,
        message: 'Bad Request',
        code: 'VALIDATION_ERROR',
        details: {
          'lossEntries[0].quantity': { code: 'LOSS_ENTRY_INSUFFICIENT_STOCK' },
          'lossEntries[0].comment': { code: 'LOSS_ENTRY_COMMENT_INVALID' },
        },
      },
    });
    setup();
    await fillLoss(user);
    await user.clear(getQuantity(1));
    await user.type(getQuantity(1), '95');
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() => expect(getQuantity(1)).toHaveFocus());
    expect(getQuantity(1)).toHaveAccessibleDescription(
      'This field needs attention.'
    );
    expect(
      screen.queryByRole('dialog', { name: 'Bad Request' })
    ).not.toBeInTheDocument();
    await pickOption(user, getProduct(1), /Sunflower Oil/);
    expect(getQuantity(1)).toHaveAccessibleDescription('Only 80 available');
    expect(
      screen.getByLabelText('Comment for row 1')
    ).toHaveAccessibleDescription('This field needs attention.');
    await user.clear(getQuantity(1));
    await user.type(getQuantity(1), '4');
    expect(getQuantity(1)).not.toHaveAttribute('aria-invalid', 'true');
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it('binds INVENTORY_LOSS_NUMBER_ALREADY_EXISTS to lossNumber without a redundant toast', async () => {
    const user = userEvent.setup();
    createLossMock.mockResolvedValueOnce({
      ok: false,
      error: {
        status: 409,
        message: 'Inventory loss with this number already exists.',
        code: 'INVENTORY_LOSS_NUMBER_ALREADY_EXISTS',
      },
    });
    setup();
    await fillLoss(user);
    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    const lossNumber = screen.getByRole('textbox', { name: /Loss number/ });
    expect(
      await screen.findByText('A loss with this number already exists')
    ).toBeVisible();
    expect(lossNumber).toHaveAccessibleDescription(
      'A loss with this number already exists'
    );
    expect(
      screen.queryByRole('dialog', {
        name: 'A loss with this number already exists',
      })
    ).not.toBeInTheDocument();
  });
});
