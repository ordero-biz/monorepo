import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getSupplies } from '@/lib/client/api/supplies';
import { getSupplyDetailRoute } from '@/lib/client/routes';
import { SUPPLY_STATUS } from '@/lib/domain/supplies/constants';
import type { Supply } from '@/lib/domain/supplies/types';
import { prepareStoreSetup } from '@/test/prepareSetup';
import { SuppliesList } from './SuppliesList';
import type { SuppliesListProps } from './types';

vi.mock('@/lib/client/api/supplies', async () => ({
  ...(await vi.importActual<typeof import('@/lib/client/api/supplies')>(
    '@/lib/client/api/supplies'
  )),
  getSupplies: vi.fn(),
}));

const getSuppliesMock = vi.mocked(getSupplies);
const setPaginationMock = vi.fn();

const supply = {
  comment: null,
  completedAt: null,
  completedBy: null,

  id: 1,
  supplier: { id: 2, name: 'Fresh Farms', status: 'ACTIVE' },
  warehouse: { id: 3, name: 'Main warehouse', status: 'ACTIVE' },
  status: SUPPLY_STATUS.DRAFT,
  supplyNumber: 'SUP-001',
  supplierInvoiceNumber: 'INV-001',

  totalPrice: 48.5,
  createdAt: '2026-08-01T10:30:00.000Z',
} satisfies Supply;

const createPagination = ({ page = 1, size = 10 } = {}) => ({
  page,
  setPagination: setPaginationMock,
  size,
});

const { setup } = prepareStoreSetup<SuppliesListProps>({
  component: SuppliesList,
  props: {
    pagination: createPagination(),
    search: {
      onClear: vi.fn(),
      onSubmit: vi.fn(),
      onValueChange: vi.fn(),
      value: '',
    },
  },
});

describe('SuppliesList', () => {
  beforeEach(() => {
    getSuppliesMock.mockReset();
    setPaginationMock.mockReset();
  });

  it('renders a loading state while supplies are loading', () => {
    getSuppliesMock.mockReturnValue(new Promise(() => {}));

    setup();

    expect(screen.getByText('Loading supplies...')).toBeVisible();
    expect(
      screen.getByRole('searchbox', { name: 'Search supplies' })
    ).toBeDisabled();
  });

  it('renders an error state and retries loading supplies', async () => {
    getSuppliesMock
      .mockResolvedValueOnce({
        ok: false,
        error: { status: 500, message: 'Could not load supplies.' },
      })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          content: [supply],
          page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
        },
      });
    const user = userEvent.setup();

    setup();

    expect(
      await screen.findByText("We couldn't load your supplies right now.")
    ).toBeVisible();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('SUP-001')).toBeVisible();
    expect(getSuppliesMock).toHaveBeenCalledTimes(2);
  });

  it('renders supply rows from the API response', async () => {
    getSuppliesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [supply],
        page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
      },
    });

    setup();

    expect(
      await screen.findByRole('table', { name: 'Supplies list' })
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'SUP-001' })).toHaveAttribute(
      'href',
      getSupplyDetailRoute(1)
    );
    expect(screen.getByText('Fresh Farms')).toBeVisible();
    expect(screen.getByText('Main warehouse')).toBeVisible();
    expect(screen.getByText('Draft')).toBeVisible();
    expect(screen.getByText('INV-001')).toBeVisible();
    expect(screen.getByText('$48.50')).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual([
      'Supply number',
      'Supplier',
      'Warehouse',
      'Status',
      'Invoice number',
      'Supply value',
      'Created at',
    ]);
    expect(screen.getByText('01 Aug 2026')).toBeVisible();
  });

  it('requests supplies with pagination input and search', async () => {
    getSuppliesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { size: 10, number: 1, totalElements: 0, totalPages: 0 },
      },
    });

    const { paginationInput } = setup({
      filter: { search: 'SUP-001' },
      paginationInput: { page: 2, size: 10, sort: ['createdAt,desc'] },
    });

    await waitFor(() => {
      expect(getSuppliesMock).toHaveBeenCalledWith(paginationInput, {
        search: 'SUP-001',
      });
    });
    expect(
      await screen.findByText('No supplies match your search.')
    ).toBeVisible();
  });

  it('preserves server row order without offering page-local sorting', async () => {
    getSuppliesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [
          { ...supply, id: 2, supplyNumber: 'SUP-002', totalPrice: 100 },
          supply,
        ],
        page: { size: 10, number: 0, totalElements: 20, totalPages: 2 },
      },
    });

    setup();

    const table = await screen.findByRole('table', { name: 'Supplies list' });
    const [header, firstRow, secondRow] = within(table).getAllByRole('row');

    expect(within(header).queryByRole('button')).not.toBeInTheDocument();
    expect(within(firstRow).getByText('SUP-002')).toBeVisible();
    expect(within(secondRow).getByText('SUP-001')).toBeVisible();
  });

  it('renders an empty state when there are no supplies', async () => {
    getSuppliesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
      },
    });

    setup();

    expect(await screen.findByText('No supplies found.')).toBeVisible();
  });

  it('announces the result count only after the new search results arrive', async () => {
    let resolveSearch: (
      value: Awaited<ReturnType<typeof getSupplies>>
    ) => void = () => {};

    getSuppliesMock
      .mockResolvedValueOnce({
        ok: true,
        data: {
          content: [supply],
          page: { size: 10, number: 0, totalElements: 3, totalPages: 1 },
        },
      })
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveSearch = resolve;
        })
      );

    const { renderResult } = setup();

    await screen.findByText('SUP-001');
    expect(screen.getByText('3')).toBeVisible();

    renderResult.rerender({ filter: { search: 'SUP-001' } });

    await waitFor(() => {
      expect(getSuppliesMock).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByText('SUP-001')).toBeVisible();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByText('...')).toBeVisible();

    resolveSearch({
      ok: true,
      data: {
        content: [supply],
        page: { size: 10, number: 0, totalElements: 1, totalPages: 1 },
      },
    });

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('1 supply found');
    });
  });

  it('delegates pagination changes to the supplied controller', async () => {
    getSuppliesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { size: 25, number: 0, totalElements: 51, totalPages: 3 },
      },
    });
    const user = userEvent.setup();

    setup({ pagination: createPagination({ size: 25 }) });

    await user.click(
      await screen.findByRole('button', { name: 'Go to next page' })
    );

    expect(setPaginationMock).toHaveBeenCalledWith({ page: 2, size: 25 });
  });

  it('returns to the last page when the requested page is out of range', async () => {
    getSuppliesMock.mockResolvedValue({
      ok: true,
      data: {
        content: [],
        page: { size: 10, number: 8, totalElements: 15, totalPages: 2 },
      },
    });

    setup({
      pagination: createPagination({ page: 9 }),
      paginationInput: { page: 9, size: 10 },
    });

    await waitFor(() => {
      expect(setPaginationMock).toHaveBeenCalledWith({
        page: 2,
        replace: true,
        size: 10,
      });
    });
  });

  it('does not redirect using stale placeholder metadata while a new search loads', async () => {
    let resolveNextSearch: (
      value: Awaited<ReturnType<typeof getSupplies>>
    ) => void = () => {};

    getSuppliesMock
      .mockResolvedValueOnce({
        ok: true,
        data: {
          content: [],
          page: { size: 10, number: 1, totalElements: 5, totalPages: 1 },
        },
      })
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveNextSearch = resolve;
        })
      );

    const { renderResult } = setup({
      filter: { search: 'A' },
      pagination: createPagination({ page: 2, size: 10 }),
      paginationInput: { page: 2, size: 10 },
    });

    await waitFor(() => {
      expect(setPaginationMock).toHaveBeenCalledTimes(1);
    });
    setPaginationMock.mockClear();

    renderResult.rerender({
      filter: { search: 'B' },
      pagination: createPagination({ page: 2, size: 10 }),
      paginationInput: { page: 2, size: 10 },
    });

    await waitFor(() => {
      expect(getSuppliesMock).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByText('...')).toBeVisible();
    expect(setPaginationMock).not.toHaveBeenCalled();

    resolveNextSearch({
      ok: true,
      data: {
        content: [supply],
        page: { size: 10, number: 1, totalElements: 20, totalPages: 2 },
      },
    });

    expect(await screen.findByText('SUP-001')).toBeVisible();
    expect(setPaginationMock).not.toHaveBeenCalled();
  });

  it('keeps the previous empty message while clearing a search loads', async () => {
    let resolveUnfiltered: (
      value: Awaited<ReturnType<typeof getSupplies>>
    ) => void = () => {};

    getSuppliesMock
      .mockResolvedValueOnce({
        ok: true,
        data: {
          content: [],
          page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
        },
      })
      .mockReturnValueOnce(
        new Promise((resolve) => {
          resolveUnfiltered = resolve;
        })
      );

    const { renderResult } = setup({
      filter: { search: 'MISSING' },
    });

    expect(
      await screen.findByText('No supplies match your search.')
    ).toBeVisible();

    renderResult.rerender({
      filter: undefined,
    });

    await waitFor(() => {
      expect(getSuppliesMock).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByText('No supplies match your search.')).toBeVisible();
    expect(screen.queryByText('No supplies found.')).not.toBeInTheDocument();

    resolveUnfiltered({
      ok: true,
      data: {
        content: [],
        page: { size: 10, number: 0, totalElements: 0, totalPages: 0 },
      },
    });

    expect(await screen.findByText('No supplies found.')).toBeVisible();
  });
});
