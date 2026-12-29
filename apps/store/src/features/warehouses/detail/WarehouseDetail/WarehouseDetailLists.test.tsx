import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  getWarehouseStock,
  getWarehouseSupplies,
  getWarehouseTransfers,
  getWarehouseTransfersSummary,
} from '@/lib/client/api/warehouses';
import type { Transfer } from '@/lib/domain/transfers/types';
import type { WarehouseSupply } from '@/lib/domain/warehouses/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import type { WarehouseDetailListsProps } from './types';
import { WarehouseDetailLists } from './WarehouseDetailLists';

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/warehouse/7',
  useSearchParams: () => navigation.searchParams,
  useRouter: () => ({ push: navigation.push, replace: navigation.replace }),
}));
vi.mock('@/lib/client/api/warehouses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/warehouses')>(
    '@/lib/client/api/warehouses'
  )),
  getWarehouseStock: vi.fn(),
  getWarehouseSupplies: vi.fn(),
  getWarehouseTransfers: vi.fn(),
  getWarehouseTransfersSummary: vi.fn(),
}));

const supply: WarehouseSupply = {
  id: 48,
  supplier: { id: 2, name: 'Roastworks', status: 'ACTIVE' },
  status: 'COMPLETED',
  supplyNumber: 'SUP-0048',
  supplierInvoiceNumber: 'INV-148',
  createdAt: '2026-10-28T10:00:00Z',
  totalPrice: 2400,
};
const supplies = {
  content: [supply],
  page: { number: 0, size: 10, totalElements: 21, totalPages: 3 },
};
const transfer: Transfer = {
  id: 31,
  sourceWarehouse: { id: 7, name: 'Main', status: 'ACTIVE' },
  destinationWarehouse: { id: 9, name: 'Outlet', status: 'ACTIVE' },
  transferNumber: 'TR-0031',
  status: 'IN_TRANSIT',
  comment: null,
  dispatchedAt: '2026-10-29T10:00:00Z',
  completedAt: null,
  createdAt: '2026-10-28T10:00:00Z',
  version: 1,
};
const incomingTransfer: Transfer = {
  ...transfer,
  id: 32,
  sourceWarehouse: { id: 11, name: 'Supplier hub', status: 'ACTIVE' },
  destinationWarehouse: { id: 7, name: 'Main', status: 'ACTIVE' },
  transferNumber: 'TR-0032',
};
const transfers = {
  content: [transfer, incomingTransfer],
  page: { number: 0, size: 10, totalElements: 4, totalPages: 1 },
};
const { setup } = prepareStoreSetup<WarehouseDetailListsProps>({
  component: WarehouseDetailLists,
  props: { warehouseId: '7', paginationInput: { page: 1, size: 10 } },
});

describe('WarehouseDetailLists', () => {
  beforeEach(() => {
    navigation.push.mockReset();
    navigation.replace.mockReset();
    navigation.searchParams = new URLSearchParams();
    vi.mocked(getWarehouseStock)
      .mockReset()
      .mockResolvedValue({
        ok: true,
        data: {
          content: [],
          page: { number: 0, size: 10, totalElements: 0, totalPages: 0 },
        },
      });
    vi.mocked(getWarehouseSupplies)
      .mockReset()
      .mockResolvedValue({ ok: true, data: supplies });
    vi.mocked(getWarehouseTransfers)
      .mockReset()
      .mockResolvedValue({ ok: true, data: transfers });
    vi.mocked(getWarehouseTransfersSummary)
      .mockReset()
      .mockResolvedValue({
        ok: true,
        data: { incoming: [{ status: 'IN_TRANSIT', count: 1 }], outgoing: [] },
      });
  });

  it.each([
    '',
    'view=unknown',
  ])('defaults to products for %s and fetches only stock', async (search) => {
    navigation.searchParams = new URLSearchParams(search);
    setup();
    expect(
      await screen.findByRole('table', { name: 'Warehouse products' })
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Products', pressed: true })
    ).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Products' })).toBeVisible();
    expect(screen.queryByText('0', { exact: true })).not.toBeInTheDocument();
    expect(getWarehouseSupplies).not.toHaveBeenCalled();
    expect(getWarehouseTransfers).not.toHaveBeenCalled();
  });

  it('switches via the URL, resets pagination and sorting, and keeps unrelated parameters', async () => {
    navigation.searchParams = new URLSearchParams(
      'page=3&size=25&sort=quantity,desc&source=overview'
    );
    const user = userEvent.setup();
    const { renderResult } = setup({ paginationInput: { page: 3, size: 25 } });
    await screen.findByRole('table', { name: 'Warehouse products' });
    await user.click(screen.getByRole('button', { name: 'Supplies' }));
    expect(navigation.push).toHaveBeenCalledExactlyOnceWith(
      '/warehouse/7?page=1&size=25&source=overview&view=supplies',
      { scroll: false }
    );
    navigation.searchParams = new URLSearchParams(
      'page=1&size=25&source=overview&view=supplies'
    );
    renderResult.rerender({ paginationInput: { page: 1, size: 25 } });
    expect(
      await screen.findByRole('table', { name: 'Warehouse supplies' })
    ).toBeVisible();
    expect(
      screen.queryByRole('table', { name: 'Warehouse products' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Supplies', pressed: true })
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Supplies' }));
    expect(navigation.push).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Products' }));
    expect(navigation.push).toHaveBeenLastCalledWith(
      '/warehouse/7?page=1&size=25&source=overview&view=products',
      { scroll: false }
    );
  });

  it('renders warehouse supplies and links to details without repeating warehouse or total columns', async () => {
    navigation.searchParams = new URLSearchParams('view=supplies');
    setup();
    const table = await screen.findByRole('table', {
      name: 'Warehouse supplies',
    });
    expect(
      within(table).getByRole('link', { name: 'SUP-0048' })
    ).toHaveAttribute('href', '/warehouse/supplies/48');
    expect(screen.getByText('21')).toBeVisible();
    for (const text of ['Roastworks', 'INV-148', '$2,400.00']) {
      expect(within(table).getByText(text)).toBeVisible();
    }
    expect(
      within(table).getByRole('columnheader', { name: 'Supply value' })
    ).toBeVisible();
    expect(
      within(table).queryByRole('columnheader', { name: 'Warehouse' })
    ).not.toBeInTheDocument();
    expect(
      within(table).queryByRole('columnheader', { name: 'Quantity' })
    ).not.toBeInTheDocument();
    expect(getWarehouseSupplies).toHaveBeenCalledExactlyOnceWith('7', {
      page: 1,
      size: 10,
    });
    expect(screen.getByRole('heading', { name: 'Supplies' })).toBeVisible();
    expect(screen.getByText('21', { exact: true })).toBeVisible();
    expect(
      screen.queryByRole('heading', { name: 'Products' })
    ).not.toBeInTheDocument();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual([
      'Supply number',
      'Supplier',
      'Invoice number',
      'Supply value',
      'Created at',
    ]);
    expect(getWarehouseStock).not.toHaveBeenCalled();
    expect(getWarehouseTransfers).not.toHaveBeenCalled();
  });

  it('shows a nullable invoice fallback and zero supply value', async () => {
    navigation.searchParams = new URLSearchParams('view=supplies');
    vi.mocked(getWarehouseSupplies).mockResolvedValue({
      ok: true,
      data: {
        ...supplies,
        content: [
          {
            ...supply,
            status: 'DRAFT',
            supplierInvoiceNumber: null,
            totalPrice: 0,
          },
        ],
      },
    });
    setup();
    const table = await screen.findByRole('table', {
      name: 'Warehouse supplies',
    });
    expect(within(table).getByRole('link', { name: 'SUP-0048' })).toBeVisible();
    expect(within(table).getByText('$0.00')).toBeVisible();
    expect(within(table).getByText('-')).toBeVisible();
  });

  it('keeps the switcher available while supplies load', () => {
    navigation.searchParams = new URLSearchParams('view=supplies');
    vi.mocked(getWarehouseSupplies).mockReturnValue(new Promise(() => {}));
    setup();
    expect(screen.getByText('Loading warehouse supplies...')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Supplies' })).toBeVisible();
    expect(screen.queryByText('0', { exact: true })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Products' })).toBeEnabled();
  });

  it('keeps the switcher available for empty supplies', async () => {
    navigation.searchParams = new URLSearchParams('view=supplies');
    vi.mocked(getWarehouseSupplies).mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { number: 0, size: 10, totalElements: 0, totalPages: 0 },
      },
    });
    setup();
    expect(
      await screen.findByText('No supplies for this warehouse yet.')
    ).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Supplies' })).toBeVisible();
    expect(screen.queryByText('0', { exact: true })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Products' })).toBeEnabled();
  });

  it('retries supplies after a failure and keeps switching available', async () => {
    navigation.searchParams = new URLSearchParams('view=supplies');
    vi.mocked(getWarehouseSupplies).mockResolvedValueOnce({
      ok: false,
      error: { status: 503, message: 'Unavailable' },
    });
    const user = userEvent.setup();
    setup();
    expect(
      await screen.findByText(
        "We couldn't load this warehouse's supplies right now."
      )
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Products' })).toBeEnabled();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('link', { name: 'SUP-0048' })).toBeVisible();
    expect(getWarehouseSupplies).toHaveBeenCalledTimes(2);
  });

  it('renders the server page without slicing it and preserves supplies mode during pagination', async () => {
    navigation.searchParams = new URLSearchParams(
      'view=supplies&page=2&size=10'
    );
    vi.mocked(getWarehouseSupplies).mockResolvedValue({
      ok: true,
      data: { ...supplies, page: { ...supplies.page, number: 1 } },
    });
    const user = userEvent.setup();
    const { paginationInput } = setup({
      paginationInput: { page: 2, size: 10 },
    });
    expect(await screen.findByRole('link', { name: 'SUP-0048' })).toBeVisible();
    expect(screen.getByText('11-20 of 21')).toBeVisible();
    expect(getWarehouseSupplies).toHaveBeenCalledWith('7', paginationInput);
    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    expect(navigation.push).toHaveBeenCalledWith(
      '/warehouse/7?view=supplies&page=3&size=10',
      { scroll: false }
    );
  });

  it('renders warehouse transfers and links to transfer details', async () => {
    navigation.searchParams = new URLSearchParams('view=transfers');
    setup();
    const table = await screen.findByRole('table', {
      name: 'Warehouse transfers',
    });
    expect(
      within(table).getByRole('link', { name: 'TR-0031' })
    ).toHaveAttribute('href', '/warehouse/transfers/31');
    const [, outgoingRow, incomingRow] = within(table).getAllByRole('row');
    expect(within(outgoingRow).getByText('Out')).toBeVisible();
    expect(within(outgoingRow).getByText('Outlet')).toBeVisible();
    expect(within(incomingRow).getByText('In')).toBeVisible();
    expect(within(incomingRow).getByText('Supplier hub')).toBeVisible();
    expect(within(table).queryByText('Main')).not.toBeInTheDocument();
    expect(getWarehouseTransfers).toHaveBeenCalledExactlyOnceWith(
      '7',
      { page: 1, size: 10 },
      undefined
    );
    expect(screen.getByRole('heading', { name: 'Transfers' })).toBeVisible();
    expect(screen.getByText('4', { exact: true })).toBeVisible();
    expect(
      screen.getByRole('button', { name: 'Transfers', pressed: true })
    ).toBeVisible();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual(['Transfer number', 'Warehouse', 'Status', 'Created at']);
    expect(getWarehouseStock).not.toHaveBeenCalled();
    expect(getWarehouseSupplies).not.toHaveBeenCalled();
  });

  it('marks returning transfers by where the goods move', async () => {
    navigation.searchParams = new URLSearchParams('view=transfers');
    vi.mocked(getWarehouseTransfers).mockResolvedValue({
      ok: true,
      data: {
        ...transfers,
        content: [
          { ...transfer, status: 'REJECTED' },
          { ...incomingTransfer, status: 'REJECTED' },
        ],
      },
    });
    setup();
    const table = await screen.findByRole('table', {
      name: 'Warehouse transfers',
    });
    const [, sourceRow, destinationRow] = within(table).getAllByRole('row');
    expect(within(sourceRow).getByText('In')).toBeVisible();
    expect(within(sourceRow).getByText('Outlet')).toBeVisible();
    expect(within(destinationRow).getByText('Out')).toBeVisible();
    expect(within(destinationRow).getByText('Supplier hub')).toBeVisible();
  });

  it('shows the transfers summary in the transfers list header', async () => {
    navigation.searchParams = new URLSearchParams('view=transfers');
    setup();

    await screen.findByRole('table', { name: 'Warehouse transfers' });
    expect(
      await screen.findByRole('region', { name: 'Transfers summary' })
    ).toBeVisible();
  });

  it('does not request the transfers summary outside the transfers view', async () => {
    setup();

    await screen.findByRole('table', { name: 'Warehouse products' });
    expect(getWarehouseTransfersSummary).not.toHaveBeenCalled();
  });

  it('filters transfers by the summary pair from the URL', async () => {
    navigation.searchParams = new URLSearchParams(
      'view=transfers&direction=incoming&status=IN_TRANSIT'
    );
    setup();

    await screen.findByRole('table', { name: 'Warehouse transfers' });
    expect(getWarehouseTransfers).toHaveBeenCalledExactlyOnceWith(
      '7',
      { page: 1, size: 10 },
      { direction: 'incoming', status: 'IN_TRANSIT' }
    );
    expect(
      await screen.findByRole('button', {
        name: /Incoming.*In transit/,
        pressed: true,
      })
    ).toBeVisible();
  });

  it('applies a summary pair as the filter from the first page', async () => {
    const user = userEvent.setup();
    navigation.searchParams = new URLSearchParams('view=transfers&page=2');
    setup();

    await screen.findByRole('table', { name: 'Warehouse transfers' });
    await user.click(
      await screen.findByRole('button', { name: /Incoming.*In transit/ })
    );

    expect(navigation.push).toHaveBeenCalledExactlyOnceWith(
      '/warehouse/7?view=transfers&page=1&direction=incoming&status=IN_TRANSIT&size=10',
      { scroll: false }
    );
  });

  it('clears the filter when the selected summary pair is clicked again', async () => {
    const user = userEvent.setup();
    navigation.searchParams = new URLSearchParams(
      'view=transfers&direction=incoming&status=IN_TRANSIT'
    );
    setup();

    await screen.findByRole('table', { name: 'Warehouse transfers' });
    await user.click(
      await screen.findByRole('button', {
        name: /Incoming.*In transit/,
        pressed: true,
      })
    );

    expect(navigation.push).toHaveBeenCalledExactlyOnceWith(
      '/warehouse/7?view=transfers&page=1&size=10',
      { scroll: false }
    );
  });

  it('drops the transfer filter when switching lists', async () => {
    const user = userEvent.setup();
    navigation.searchParams = new URLSearchParams(
      'view=transfers&direction=incoming&status=IN_TRANSIT'
    );
    setup();

    await screen.findByRole('table', { name: 'Warehouse transfers' });
    await user.click(screen.getByRole('button', { name: 'Products' }));

    expect(navigation.push).toHaveBeenCalledExactlyOnceWith(
      '/warehouse/7?view=products&page=1',
      { scroll: false }
    );
  });

  it('keeps the switcher available while transfers load', () => {
    navigation.searchParams = new URLSearchParams('view=transfers');
    vi.mocked(getWarehouseTransfers).mockReturnValue(new Promise(() => {}));
    setup();
    expect(screen.getByText('Loading warehouse transfers...')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Transfers' })).toBeVisible();
    expect(screen.queryByText('0', { exact: true })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Products' })).toBeEnabled();
  });

  it('keeps the switcher available for empty transfers', async () => {
    navigation.searchParams = new URLSearchParams('view=transfers');
    // Hides the summary so its zero counts do not match the total.
    vi.mocked(getWarehouseTransfersSummary).mockResolvedValue({
      ok: false,
      error: { status: 503, message: 'Unavailable' },
    });
    vi.mocked(getWarehouseTransfers).mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { number: 0, size: 10, totalElements: 0, totalPages: 0 },
      },
    });
    setup();
    expect(
      await screen.findByText('No transfers for this warehouse yet.')
    ).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Transfers' })).toBeVisible();
    expect(screen.queryByText('0', { exact: true })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Products' })).toBeEnabled();
  });

  it('shows the filtered empty message when an active transfer filter returns no rows', async () => {
    navigation.searchParams = new URLSearchParams(
      'view=transfers&direction=incoming&status=IN_TRANSIT'
    );
    vi.mocked(getWarehouseTransfers).mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { number: 0, size: 10, totalElements: 0, totalPages: 0 },
      },
    });
    setup();
    expect(
      await screen.findByText('No transfers match this filter.')
    ).toBeVisible();
    expect(
      screen.queryByText('No transfers for this warehouse yet.')
    ).not.toBeInTheDocument();
  });

  it('renders the server page without slicing it and preserves transfers mode during pagination', async () => {
    navigation.searchParams = new URLSearchParams(
      'view=transfers&page=2&size=10'
    );
    vi.mocked(getWarehouseTransfers).mockResolvedValue({
      ok: true,
      data: {
        ...transfers,
        page: { number: 1, size: 10, totalElements: 21, totalPages: 3 },
      },
    });
    const user = userEvent.setup();
    const { paginationInput } = setup({
      paginationInput: { page: 2, size: 10 },
    });
    expect(await screen.findByRole('link', { name: 'TR-0031' })).toBeVisible();
    expect(screen.getByText('11-20 of 21')).toBeVisible();
    expect(getWarehouseTransfers).toHaveBeenCalledWith(
      '7',
      paginationInput,
      undefined
    );
    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    expect(navigation.push).toHaveBeenCalledWith(
      '/warehouse/7?view=transfers&page=3&size=10',
      { scroll: false }
    );
  });

  it('switches to transfers via the URL', async () => {
    const user = userEvent.setup();
    setup();
    await screen.findByRole('table', { name: 'Warehouse products' });
    await user.click(screen.getByRole('button', { name: 'Transfers' }));
    expect(navigation.push).toHaveBeenCalledExactlyOnceWith(
      '/warehouse/7?view=transfers&page=1',
      { scroll: false }
    );
  });

  it('retries transfers after a failure', async () => {
    navigation.searchParams = new URLSearchParams('view=transfers');
    vi.mocked(getWarehouseTransfers).mockResolvedValueOnce({
      ok: false,
      error: { status: 503, message: 'Unavailable' },
    });
    const user = userEvent.setup();
    setup();
    expect(
      await screen.findByText(
        "We couldn't load this warehouse's transfers right now."
      )
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('link', { name: 'TR-0031' })).toBeVisible();
    expect(getWarehouseTransfers).toHaveBeenCalledTimes(2);
  });
});
