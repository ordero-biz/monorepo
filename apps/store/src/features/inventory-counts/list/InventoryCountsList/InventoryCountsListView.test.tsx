import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getInventoryCounts } from '@/lib/client/api/inventory-counts';
import { getWarehouse, getWarehouses } from '@/lib/client/api/warehouses';
import { INVENTORY_COUNT_STATUS } from '@/lib/domain/inventory-counts/constants';
import type { InventoryCount } from '@/lib/domain/inventory-counts/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { InventoryCountsListView } from './InventoryCountsListView';

const mocks = vi.hoisted(() => ({
  pathname: '/warehouse/inventory-counts',
  push: vi.fn(),
  replace: vi.fn(),
  searchParams: new URLSearchParams(),
}));

vi.mock('next/navigation', async () => ({
  ...(await vi.importActual<typeof import('next/navigation')>(
    'next/navigation'
  )),
  usePathname: () => mocks.pathname,
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
  useSearchParams: () => mocks.searchParams,
}));

vi.mock('@/lib/client/api/inventory-counts', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/inventory-counts')>(
    '@/lib/client/api/inventory-counts'
  )),
  getInventoryCounts: vi.fn(),
}));

vi.mock('@/lib/client/api/warehouses', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/warehouses')>(
    '@/lib/client/api/warehouses'
  )),
  getWarehouse: vi.fn(),
  getWarehouses: vi.fn(),
}));

const getInventoryCountsMock = vi.mocked(getInventoryCounts);
const getWarehouseMock = vi.mocked(getWarehouse);
const getWarehousesMock = vi.mocked(getWarehouses);

const inventoryCount = {
  id: 7,
  warehouse: { id: 3, name: 'Main warehouse', status: 'ACTIVE' },
  inventoryCountNumber: 'INV-007',
  status: INVENTORY_COUNT_STATUS.COMPLETED,
  comment: null,
  startedAt: '2026-12-30T10:00:00Z',
  startedBy: 'owner@example.test',
  completedAt: '2026-12-31T10:00:00Z',
  completedBy: 'owner@example.test',
  createdAt: '2026-12-29T10:00:00Z',
  createdBy: 'owner@example.test',
  updatedAt: '2026-12-31T10:00:00Z',
  updatedBy: 'owner@example.test',
  version: 3,
} satisfies InventoryCount;

const warehouse = {
  ...inventoryCount.warehouse,
  address: null,
  comment: '',
  phone: null,
  totalItemQuantity: 0,
  totalPrice: 0,
};

const createPage = (content: InventoryCount[], totalElements?: number) => ({
  ok: true as const,
  data: {
    content,
    page: {
      size: 10,
      number: 0,
      totalElements: totalElements ?? content.length,
      totalPages: Math.ceil((totalElements ?? content.length) / 10),
    },
  },
});

const loadError = {
  ok: false as const,
  error: { status: 500, message: 'Could not load inventory counts.' },
};

const { setup } = prepareStoreSetup({
  component: InventoryCountsListView,
});

describe('InventoryCountsListView', () => {
  beforeEach(() => {
    getInventoryCountsMock.mockReset();
    getWarehouseMock.mockReset();
    getWarehousesMock.mockReset();
    mocks.push.mockReset();
    mocks.replace.mockReset();
    mocks.searchParams = new URLSearchParams();
    getWarehouseMock.mockResolvedValue({ ok: true, data: warehouse });
    getWarehousesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [warehouse],
        page: { size: 100, number: 0, totalElements: 1, totalPages: 1 },
      },
    });
  });

  it('renders a loading state', () => {
    getInventoryCountsMock.mockReturnValue(new Promise(() => {}));

    setup();

    expect(screen.getByText('Loading inventory counts...')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Filters' })).toBeDisabled();
  });

  it('renders inventory counts from the API response', async () => {
    getInventoryCountsMock.mockResolvedValue(
      createPage([
        inventoryCount,
        {
          ...inventoryCount,
          id: 8,
          inventoryCountNumber: 'INV-008',
          status: INVENTORY_COUNT_STATUS.DRAFT,
          startedAt: null,
          startedBy: null,
          completedAt: null,
          completedBy: null,
        },
      ])
    );

    setup();

    const table = await screen.findByRole('table', {
      name: 'Inventory counts list',
    });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual([
      'Count number',
      'Warehouse',
      'Status',
      'Started at',
      'Completed at',
      'Created at',
    ]);

    const [, completedRow, draftRow] = within(table).getAllByRole('row');
    expect(
      within(completedRow)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual([
      'INV-007',
      'Main warehouse',
      'Completed',
      '30 Dec 2026',
      '31 Dec 2026',
      '29 Dec 2026',
    ]);
    expect(
      within(draftRow)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    ).toEqual(['INV-008', 'Main warehouse', 'Draft', '-', '-', '29 Dec 2026']);
  });

  it('retries after a failed request', async () => {
    getInventoryCountsMock
      .mockResolvedValueOnce(loadError)
      .mockResolvedValueOnce(createPage([inventoryCount]));
    const user = userEvent.setup();

    setup();

    expect(
      await screen.findByText(
        "We couldn't load your inventory counts right now."
      )
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('INV-007')).toBeVisible();
    expect(getInventoryCountsMock).toHaveBeenCalledTimes(2);
  });

  it('filters by status in the panel from the first page and returns to all statuses', async () => {
    mocks.searchParams = new URLSearchParams('page=2&size=25');
    getInventoryCountsMock.mockResolvedValue(createPage([]));
    const user = userEvent.setup();

    setup();

    await screen.findByText('No inventory counts found.');
    await user.click(screen.getByRole('button', { name: 'Filters' }));
    const statusSelect = screen.getByRole('combobox', { name: 'Status' });
    expect(statusSelect).toHaveTextContent('All statuses');

    await user.click(statusSelect);
    await user.click(
      await screen.findByRole('option', { name: 'In progress' })
    );

    expect(mocks.push).toHaveBeenLastCalledWith(
      '/warehouse/inventory-counts?page=1&size=25&status=IN_PROGRESS',
      { scroll: false }
    );
    expect(getInventoryCountsMock).toHaveBeenLastCalledWith(
      { page: 1, size: 25 },
      { status: 'IN_PROGRESS' }
    );
    expect(
      await screen.findByText('No inventory counts match these filters.')
    ).toBeInTheDocument();

    await user.click(statusSelect);
    await user.click(
      await screen.findByRole('option', { name: 'All statuses' })
    );

    expect(mocks.push).toHaveBeenLastCalledWith(
      '/warehouse/inventory-counts?page=1&size=25',
      { scroll: false }
    );
  });

  it('removes only the status from the applied filters', async () => {
    mocks.searchParams = new URLSearchParams(
      'page=2&size=25&status=DRAFT&warehouseId=3'
    );
    getInventoryCountsMock.mockResolvedValue(createPage([inventoryCount]));
    const user = userEvent.setup();

    setup();

    await user.click(
      await screen.findByRole('button', { name: 'Remove Status Draft' })
    );

    expect(mocks.push).toHaveBeenLastCalledWith(
      '/warehouse/inventory-counts?page=1&size=25&warehouseId=3',
      { scroll: false }
    );
  });

  it('clears both filters with one history entry', async () => {
    mocks.searchParams = new URLSearchParams(
      'page=2&size=25&status=DRAFT&warehouseId=3'
    );
    getInventoryCountsMock.mockResolvedValue(createPage([inventoryCount]));
    const user = userEvent.setup();

    setup();

    await user.click(await screen.findByRole('button', { name: 'Clear all' }));

    expect(mocks.push).toHaveBeenCalledExactlyOnceWith(
      '/warehouse/inventory-counts?page=1&size=25',
      { scroll: false }
    );
    expect(screen.getByRole('button', { name: 'Filters' })).toHaveFocus();
  });

  it('filters by warehouse in the panel and keeps the status', async () => {
    mocks.searchParams = new URLSearchParams('page=2&size=25&status=DRAFT');
    getInventoryCountsMock.mockResolvedValue(createPage([]));
    const user = userEvent.setup();

    setup();

    await screen.findByText('No inventory counts match these filters.');
    await user.click(
      screen.getByRole('button', { name: 'Filters, 1 applied' })
    );
    await user.click(screen.getByRole('combobox', { name: 'Warehouse' }));
    await user.click(
      await screen.findByRole('option', { name: 'Main warehouse' })
    );

    expect(mocks.push).toHaveBeenLastCalledWith(
      '/warehouse/inventory-counts?page=1&size=25&status=DRAFT&warehouseId=3',
      { scroll: false }
    );
    expect(getInventoryCountsMock).toHaveBeenLastCalledWith(
      { page: 1, size: 25 },
      { warehouseId: 3, status: 'DRAFT' }
    );

    await user.click(screen.getByRole('button', { name: 'Close filters' }));
    expect(
      await screen.findByRole('list', { name: 'Applied filters' })
    ).toHaveTextContent('Status:DraftWarehouse:Main warehouse');

    await user.click(
      screen.getByRole('button', { name: 'Remove Warehouse Main warehouse' })
    );

    expect(mocks.push).toHaveBeenLastCalledWith(
      '/warehouse/inventory-counts?page=1&size=25&status=DRAFT',
      { scroll: false }
    );
  });

  it('lets users remove a warehouse filter that cannot be loaded', async () => {
    mocks.searchParams = new URLSearchParams('warehouseId=99');
    getWarehouseMock.mockResolvedValue({
      ok: false,
      error: { status: 404, message: 'Warehouse not found.' },
    });
    getInventoryCountsMock
      .mockResolvedValueOnce(loadError)
      .mockResolvedValueOnce(createPage([inventoryCount]));
    const user = userEvent.setup();

    setup();

    await user.click(
      await screen.findByRole('button', {
        name: 'Remove Warehouse Unknown warehouse',
      })
    );

    expect(await screen.findByText('INV-007')).toBeVisible();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Inventory counts' })
    ).toHaveFocus();
  });

  it('shows an unavailable warehouse in the panel and lets users clear it there', async () => {
    mocks.searchParams = new URLSearchParams('warehouseId=99');
    getWarehouseMock.mockResolvedValue({
      ok: false,
      error: { status: 404, message: 'Warehouse not found.' },
    });
    getInventoryCountsMock.mockResolvedValue(createPage([]));
    const user = userEvent.setup();

    setup();

    await screen.findByText('No inventory counts match these filters.');
    await user.click(
      screen.getByRole('button', { name: 'Filters, 1 applied' })
    );

    const warehouseField = screen.getByRole('combobox', { name: 'Warehouse' });
    await waitFor(() =>
      expect(warehouseField).toHaveValue('Unknown warehouse')
    );

    await user.click(screen.getByRole('button', { name: 'Clear warehouse' }));

    expect(warehouseField).toHaveValue('');
    expect(mocks.push).toHaveBeenLastCalledWith(
      '/warehouse/inventory-counts?page=1&size=10',
      { scroll: false }
    );
  });

  it('keeps the filters when the page changes', async () => {
    mocks.searchParams = new URLSearchParams(
      'page=1&size=10&status=COMPLETED&warehouseId=3'
    );
    getInventoryCountsMock.mockResolvedValue(createPage([inventoryCount], 25));
    const user = userEvent.setup();

    setup();

    await user.click(
      await screen.findByRole('button', { name: 'Go to next page' })
    );

    expect(mocks.push).toHaveBeenCalledWith(
      '/warehouse/inventory-counts?page=2&size=10&status=COMPLETED&warehouseId=3',
      { scroll: false }
    );
  });
});
