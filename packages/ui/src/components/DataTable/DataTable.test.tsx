import { prepareSetup } from '@ordero/test-config/react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMemo, useState } from 'react';
import { onTestFinished } from 'vitest';
import { Checkbox } from '@/ui/components/Checkbox';
import { DataTable } from './DataTable';
import { DataTableColumnHeader } from './DataTableColumnHeader';
import { DataTableSelectionCell } from './DataTableSelectionCell';
import { DataTableSelectionColumnHeader } from './DataTableSelectionColumnHeader';
import type {
  DataTableColumnDef,
  DataTableProps,
  DataTableRowSelectionState,
  DataTableSortingState,
} from './types';

type InvoiceRow = {
  amount: string;
  id: string;
  status: string;
};

const columns: DataTableColumnDef<InvoiceRow>[] = [
  {
    accessorKey: 'id',
    header: 'Invoice',
  },
  {
    accessorKey: 'status',
    header: 'Status',
  },
  {
    accessorKey: 'amount',
    header: 'Amount',
    meta: {
      align: 'right',
      wrap: 'nowrap',
    },
  },
];

const data: InvoiceRow[] = [
  {
    amount: '$250.00',
    id: 'INV-001',
    status: 'Paid',
  },
  {
    amount: '$180.00',
    id: 'INV-002',
    status: 'Pending',
  },
];

const sortableColumns: DataTableColumnDef<InvoiceRow>[] = [
  {
    accessorKey: 'amount',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Amount" />
    ),
  },
];

const sortableData: InvoiceRow[] = [
  {
    amount: '$300.00',
    id: 'INV-003',
    status: 'Unpaid',
  },
  {
    amount: '$100.00',
    id: 'INV-001',
    status: 'Paid',
  },
];

const stubRowObserver = (disconnect = vi.fn()) => {
  const observes: ResizeObserverCallback[] = [];
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        observes.push(callback);
      }
      observe() {}
      disconnect = disconnect;
    }
  );
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  return observes;
};

describe('DataTable', () => {
  const { setup } = prepareSetup<DataTableProps<InvoiceRow>>({
    component: DataTable<InvoiceRow>,
    props: {
      ariaLabel: 'Invoice table',
      columns,
      data,
    },
  });

  it('exposes the table body without virtualization', () => {
    const bodyRef = { current: null };
    setup({ bodyRef });
    expect(bodyRef.current).toBe(
      screen.getByRole('table').querySelector('tbody')
    );
  });

  it('renders all current rows if virtualization still references removed rows', () => {
    setup({
      rowVirtualization: {
        measureRow: null,
        rows: [
          { index: 0, spacerHeightBefore: 0 },
          { index: 9, spacerHeightBefore: 400 },
        ],
      },
    });
    expect(screen.getByText('INV-001')).toBeVisible();
    expect(screen.getByText('INV-002')).toBeVisible();
    expect(screen.getByRole('table')).not.toHaveAttribute('aria-rowcount');
  });

  it('exposes the table body, logical positions and offscreen selection with virtualization', async () => {
    const user = userEvent.setup();
    const onRowSelectionChange = vi.fn();
    const bodyRef = { current: null };
    const measureRow = vi.fn();
    setup({
      bodyRef,
      data: [...data, { ...data[0], id: 'INV-003' }],
      getRowId: (row) => row.id,
      selection: {
        selectAllCheckboxAriaLabel: 'Select all invoices',
        onRowSelectionChange,
      },
      rowVirtualization: {
        measureRow,
        resizeRow: vi.fn(),
        rows: [
          { index: 0, spacerHeightBefore: 0 },
          { index: 2, spacerHeightBefore: 60 },
        ],
      },
    });
    expect(screen.getByRole('table')).toHaveAttribute('aria-rowcount', '4');
    expect(bodyRef.current).toBe(
      screen.getByRole('table').querySelector('tbody')
    );
    expect(measureRow).toHaveBeenCalledWith(
      screen.getByRole('row', { name: /INV-003/ })
    );
    expect(screen.getByRole('row', { name: /INV-003/ })).toHaveAttribute(
      'aria-rowindex',
      '4'
    );
    expect(screen.queryByText('INV-002')).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('checkbox', { name: 'Select all invoices' })
    );
    expect(onRowSelectionChange).toHaveBeenCalledWith({
      'INV-001': true,
      'INV-002': true,
      'INV-003': true,
    });
  });

  it('updates virtual row and footer positions when the last open detail closes', async () => {
    const disconnect = vi.fn();
    const observes = stubRowObserver(disconnect);
    const user = userEvent.setup();
    setup({
      getRowId: (row) => row.id,
      footerColumns: { id: 'Total' },
      rowDetails: {
        getLabel: (row) => row.id,
        render: (row) => `Details ${row.id}`,
      },
      rowVirtualization: {
        measureRow: null,
        resizeRow: vi.fn(),
        rows: [
          { index: 0, spacerHeightBefore: 0 },
          { index: 1, spacerHeightBefore: 0 },
        ],
      },
    });
    const table = screen.getByRole('table');
    const second = screen.getByRole('row', { name: /INV-002/ });
    const footer = screen.getByRole('row', { name: 'Total' });
    const toggle = screen.getByRole('button', {
      name: 'Show details: INV-001',
    });
    const initial = observes.length;
    const disconnected = disconnect.mock.calls.length;
    await user.click(toggle);
    expect(observes).toHaveLength(initial + 1);
    expect(disconnect).toHaveBeenCalledTimes(disconnected + 1);
    expect(table).toHaveAttribute('aria-rowcount', '5');
    expect(second).toHaveAttribute('aria-rowindex', '4');
    expect(footer).toHaveAttribute('aria-rowindex', '5');
    await user.click(toggle);
    expect(observes).toHaveLength(initial + 2);
    expect(disconnect).toHaveBeenCalledTimes(disconnected + 2);
    expect(table).toHaveAttribute('aria-rowcount', '4');
    expect(second).toHaveAttribute('aria-rowindex', '3');
    expect(footer).toHaveAttribute('aria-rowindex', '4');
  });

  it('measures a moved detail at its new index and releases observers on unmount', () => {
    const disconnect = vi.fn();
    const observes = stubRowObserver(disconnect);
    const resizeRow = vi.fn();
    const props: DataTableProps<InvoiceRow> = {
      ariaLabel: 'Invoices',
      columns,
      data,
      getRowId: (row) => row.id,
      rowDetails: {
        getLabel: (row) => row.id,
        render: (row) => row.status,
        expandedRows: { 'INV-001': true },
      },
      rowVirtualization: {
        measureRow: null,
        resizeRow,
        rows: [
          { index: 0, spacerHeightBefore: 0 },
          { index: 1, spacerHeightBefore: 0 },
        ],
      },
    };
    const { rerender, unmount } = render(<DataTable {...props} />);
    const previous = observes.length;
    rerender(<DataTable {...props} data={[...data].reverse()} />);
    const detail = screen
      .getByRole('region', { name: 'INV-001' })
      .closest('tr');
    if (!detail) throw Error('Missing detail row');
    expect(detail).toHaveAttribute('data-detail-index', '1');
    const height = vi.spyOn(detail, 'getBoundingClientRect');
    for (const size of [90, 140]) {
      height.mockReturnValue(new DOMRect(0, 0, 200, size));
      for (const callback of observes.slice(previous))
        callback([], {} as ResizeObserver);
      expect(resizeRow).toHaveBeenCalledWith(1, size);
    }
    unmount();
    expect(disconnect).toHaveBeenCalledTimes(observes.length);
  });

  it('counts offscreen details and measures an expanded row as one virtual item', () => {
    const observes = stubRowObserver();
    const resizeRow = vi.fn();
    setup({
      data: [...data, { ...data[0], id: 'INV-003' }],
      getRowId: (row) => row.id,
      rowDetails: {
        expandedRows: { 'INV-001': true, 'INV-002': true },
        getLabel: (row) => row.id,
        render: (row) => `Details ${row.id}`,
      },
      rowVirtualization: {
        measureRow: null,
        resizeRow,
        rows: [
          { index: 0, spacerHeightBefore: 0 },
          { index: 2, spacerHeightBefore: 60 },
        ],
      },
    });
    expect(screen.getByRole('table')).toHaveAttribute('aria-rowcount', '6');
    const main = screen.getByRole('row', { name: /INV-003/ });
    expect(main).toHaveAttribute('aria-rowindex', '6');
    const detail = screen
      .getByRole('region', { name: 'INV-001' })
      .closest('tr');
    expect(detail).toHaveAttribute('aria-rowindex', '3');
    expect(screen.queryByText('INV-002')).not.toBeInTheDocument();
    const first = screen.getByRole('row', { name: /Hide details.*INV-001/ });
    vi.spyOn(first, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 200, 60)
    );
    if (!detail) throw Error('Missing detail row');
    vi.spyOn(detail, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 60, 200, 100)
    );
    for (const callback of observes) callback([], {} as ResizeObserver);
    expect(resizeRow).toHaveBeenCalledWith(0, 160);
  });

  it('expands details with the keyboard and preserves edits when kept mounted', async () => {
    const user = userEvent.setup();
    setup({
      getRowId: (row) => row.id,
      selection: {},
      rowDetails: {
        getLabel: (row: InvoiceRow) => `Details for ${row.id}`,
        keepMounted: true,
        render: (row) => <input aria-label={`Note for ${row.id}`} />,
      },
    });
    const toggle = screen.getByRole('button', {
      name: 'Show details: Details for INV-001',
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveTextContent('Show details');
    expect(
      screen.queryByRole('textbox', { name: 'Note for INV-001' })
    ).not.toBeInTheDocument();
    toggle.focus();
    await user.keyboard('{Enter}');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveTextContent('Hide details');
    const details = screen.getByRole('region', { name: 'Details for INV-001' });
    expect(details).toBeVisible();
    await user.type(within(details).getByRole('textbox'), 'Keep this note');
    await user.click(toggle);
    expect(
      screen.queryByRole('region', { name: 'Details for INV-001' })
    ).not.toBeInTheDocument();
    await user.click(toggle);
    expect(
      screen.getByRole('textbox', { name: 'Note for INV-001' })
    ).toHaveValue('Keep this note');
    expect(
      screen.getByRole('checkbox', { name: 'Select row 1' })
    ).not.toBeChecked();
  });

  it('reports controlled expansion without changing it until the parent updates', async () => {
    const user = userEvent.setup();
    const { rowDetails } = setup({
      getRowId: (row: InvoiceRow) => row.id,
      rowDetails: {
        expandedRows: { 'INV-002': true },
        onExpandedRowsChange: vi.fn(),
        getLabel: (row: InvoiceRow) => `Details for ${row.id}`,
        render: (row: InvoiceRow) => `Invoice ${row.id} details`,
      },
    });
    expect(
      screen.getByRole('region', { name: 'Details for INV-002' })
    ).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Show details: Details for INV-001' })
    );
    expect(rowDetails?.onExpandedRowsChange).toHaveBeenCalledWith({
      'INV-002': true,
      'INV-001': true,
    });
    expect(
      screen.queryByRole('region', { name: 'Details for INV-001' })
    ).not.toBeInTheDocument();
  });

  it('renders the configured headers and custom cell content', () => {
    setup({
      columns: [
        {
          accessorKey: 'id',
          cell: ({ row }) => `Invoice ${row.original.id}`,
          header: 'Invoice',
        },
      ],
      data: [
        {
          amount: '$250.00',
          id: 'INV-001',
          status: 'Paid',
        },
      ],
    });

    expect(
      screen.getByRole('table', { name: 'Invoice table' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Invoice' })
    ).toBeInTheDocument();
    expect(screen.getByText('Invoice INV-001')).toBeInTheDocument();
  });

  it('renders the empty state when there are no rows', () => {
    setup({
      data: [],
      emptyMessage: 'Nothing to show here.',
    });

    expect(screen.getByText('Nothing to show here.')).toBeInTheDocument();
  });

  it('supports a heading and description above an empty table', () => {
    setup({
      data: [],
      header: (
        <div>
          <h2>Invoices</h2>
          <p>Review your invoices.</p>
        </div>
      ),
    });

    expect(screen.getByRole('heading', { name: 'Invoices' })).toBeVisible();
    expect(screen.getByText('Review your invoices.')).toBeVisible();
    expect(screen.getByText('No results.')).toBeVisible();
  });

  it('renders standalone footer content without pagination', () => {
    setup({
      footer: <a href="/invoices/export">Export invoices</a>,
    });

    expect(
      screen.getByRole('link', { name: 'Export invoices' })
    ).toHaveAttribute('href', '/invoices/export');
    expect(
      screen.queryByRole('navigation', { name: 'Table pagination' })
    ).not.toBeInTheDocument();
  });

  it('renders header content and lets users operate its controls alongside pagination', async () => {
    const onExport = vi.fn();
    const user = userEvent.setup();
    const { pagination } = setup({
      header: (
        <>
          <h2>Invoices</h2>
          <button onClick={onExport} type="button">
            Export invoices
          </button>
        </>
      ),
      pagination: { onPageChange: vi.fn(), page: 0, rowsPerPage: 1 },
    });

    expect(screen.getByRole('heading', { name: 'Invoices' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Export invoices' }));
    expect(onExport).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('button', { name: 'Go to next page' }));
    expect(pagination?.onPageChange).toHaveBeenCalledWith(1);
    expect(screen.getByRole('table', { name: 'Invoice table' })).toBeVisible();
  });

  it('keeps the header visible when the table is empty', () => {
    setup({ data: [], header: <h2>Invoices (0)</h2> });

    expect(screen.getByRole('heading', { name: 'Invoices (0)' })).toBeVisible();
    expect(screen.getByText('No results.')).toBeVisible();
  });

  it('matches footer values to leaf columns under grouped headers and selection', () => {
    const { footerColumns } = setup({
      columns: [{ header: 'Invoice details', columns }],
      footerColumns: {
        amount: <strong>$430.00</strong>,
        id: 'Total',
      },
      selection: {},
    });

    const summary = screen.getByRole('row', { name: 'Total $430.00' });
    const cells = within(summary).getAllByRole('cell');

    expect(cells).toHaveLength(4);
    expect(cells[0]).toHaveTextContent(/^$/);
    expect(cells[1]).toHaveTextContent(String(footerColumns?.id));
    expect(cells[2]).toHaveTextContent(/^$/);
    expect(cells[3]).toHaveTextContent('$430.00');
    expect(within(summary).queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it.each([
    {},
    { unknown: 'Unmatched summary' },
    { id: null, amount: false },
    { id: '' },
  ])('omits a summary row when no column has footer content: %j', (footerColumns) => {
    setup({ footerColumns });

    expect(screen.getAllByRole('row')).toHaveLength(data.length + 1);
    expect(screen.queryByText('Unmatched summary')).not.toBeInTheDocument();
  });

  it('displays a zero column total alongside the empty state', () => {
    const { footerColumns } = setup({
      data: [],
      footerColumns: { id: 'Total', amount: 0 },
    });

    expect(screen.getByText('No results.')).toBeInTheDocument();
    const summary = screen.getByRole('row', { name: 'Total 0' });
    expect(
      within(summary).getByRole('cell', { name: String(footerColumns?.amount) })
    ).toBeInTheDocument();
  });

  it('displays a numeric zero as standalone footer content', () => {
    const { footer } = setup({ footer: 0 });

    expect(screen.getByText(String(footer))).toBeInTheDocument();
  });

  it('supports both footers with pagination and independently updated summaries', async () => {
    const user = userEvent.setup();
    const { footer, pagination, renderResult } = setup({
      footer: 'Totals cover every invoice.',
      footerColumns: { id: 'Total', amount: '$430.00' },
      pagination: { onPageChange: vi.fn(), page: 0, rowsPerPage: 1 },
    });

    expect(screen.getByText(footer)).toBeInTheDocument();
    expect(
      screen.getByRole('row', { name: 'Total $430.00' })
    ).toBeInTheDocument();
    expect(screen.getByText('INV-001')).toBeInTheDocument();
    expect(screen.queryByText('INV-002')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Go to next page' }));

    expect(pagination.onPageChange).toHaveBeenCalledWith(1);
    renderResult.rerender({ pagination: { ...pagination, page: 1 } });

    expect(screen.getByText('INV-002')).toBeInTheDocument();
    expect(screen.queryByText('INV-001')).not.toBeInTheDocument();
    expect(
      screen.getByRole('row', { name: 'Total $430.00' })
    ).toBeInTheDocument();

    renderResult.rerender({
      footer: 'Totals refreshed.',
      footerColumns: { id: 'Total', amount: '$500.00' },
    });

    expect(screen.getByText('Totals refreshed.')).toBeInTheDocument();
    expect(
      screen.getByRole('row', { name: 'Total $500.00' })
    ).toBeInTheDocument();
    expect(screen.queryByText(footer)).not.toBeInTheDocument();
    expect(
      screen.queryByRole('row', { name: 'Total $430.00' })
    ).not.toBeInTheDocument();
  });

  it('renders pagination controls and pages client-side rows', async () => {
    const user = userEvent.setup();

    const { pagination } = setup({
      data: [
        ...data,
        {
          amount: '$75.00',
          id: 'INV-003',
          status: 'Overdue',
        },
      ],
      pagination: {
        onPageChange: vi.fn(),
        page: 0,
        rowsPerPage: 2,
      },
    });

    expect(
      screen.getByRole('navigation', { name: 'Table pagination' })
    ).toHaveTextContent('1-2 of 3');
    expect(screen.getByText('INV-001')).toBeInTheDocument();
    expect(screen.getByText('INV-002')).toBeInTheDocument();
    expect(screen.queryByText('INV-003')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Go to next page' }));

    expect(pagination?.onPageChange).toHaveBeenCalledWith(1);
  });

  it('supports manual pagination with current-page rows', () => {
    setup({
      data: [
        {
          amount: '$180.00',
          id: 'INV-002',
          status: 'Pending',
        },
      ],
      manualPagination: true,
      pagination: {
        count: 3,
        onPageChange: vi.fn(),
        page: 1,
        rowsPerPage: 1,
      },
    });

    expect(
      screen.getByRole('navigation', { name: 'Table pagination' })
    ).toHaveTextContent('2-2 of 3');
    expect(screen.getByText('INV-002')).toBeInTheDocument();
  });

  it('supports row selection with row and header checkboxes', async () => {
    const user = userEvent.setup();
    const onRowSelectionChange = vi.fn();

    setup({
      columns: [
        {
          accessorKey: 'id',
          cell: ({ row }) => (
            <Checkbox
              aria-label={`Select ${row.original.id}`}
              checked={row.getIsSelected()}
              disabled={!row.getCanSelect()}
              onCheckedChange={(checked) => row.toggleSelected(checked)}
            />
          ),
          header: ({ table }) => (
            <Checkbox
              aria-label="Select all rows"
              checked={table.getIsAllRowsSelected()}
              indeterminate={
                table.getIsSomeRowsSelected() && !table.getIsAllRowsSelected()
              }
              onCheckedChange={(checked) =>
                table.toggleAllRowsSelected(checked)
              }
            />
          ),
          id: 'selection',
          meta: {
            width: 56,
          },
        },
      ],
      onRowSelectionChange,
      selectable: true,
    });

    const selectFirstRow = screen.getByRole('checkbox', {
      name: 'Select INV-001',
    });

    await user.click(selectFirstRow);

    expect(
      screen.getByRole('checkbox', { name: 'Select INV-001' })
    ).toBeChecked();
    expect(onRowSelectionChange).toHaveBeenCalled();

    const selectAllRows = screen.getByRole('checkbox', {
      name: 'Select all rows',
    });

    await user.click(selectAllRows);

    expect(
      screen.getByRole('checkbox', { name: 'Select all rows' })
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Select INV-002' })
    ).toBeChecked();
  });

  it('renders a built-in selection column without adding it to the consumer columns', async () => {
    const user = userEvent.setup();
    const onRowSelectionChange = vi.fn();

    setup({
      selection: {
        getRowCheckboxAriaLabel: (row) => `Select ${row.id}`,
        onRowSelectionChange,
        selectAllCheckboxAriaLabel: 'Select all invoices',
      },
    });

    await user.click(screen.getByRole('checkbox', { name: 'Select INV-001' }));

    expect(
      screen.getByRole('checkbox', { name: 'Select INV-001' })
    ).toBeChecked();
    expect(onRowSelectionChange).toHaveBeenCalled();

    await user.click(
      screen.getByRole('checkbox', { name: 'Select all invoices' })
    );

    expect(
      screen.getByRole('checkbox', { name: 'Select all invoices' })
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Select INV-002' })
    ).toBeChecked();
  });

  it('supports row selection with reusable selection wrappers', async () => {
    const user = userEvent.setup();

    setup({
      columns: [
        {
          accessorKey: 'id',
          cell: ({ row }) => (
            <DataTableSelectionCell
              checkboxAriaLabel={`Select ${row.original.id}`}
              row={row}
            >
              <div>{row.original.id}</div>
            </DataTableSelectionCell>
          ),
          header: ({ column, table }) => (
            <DataTableSelectionColumnHeader
              checkboxAriaLabel="Select all rows"
              column={column}
              table={table}
              title="Invoice"
            />
          ),
          id: 'selection',
        },
      ],
      selectable: true,
    });

    await user.click(screen.getByRole('checkbox', { name: 'Select INV-001' }));

    expect(
      screen.getByRole('checkbox', { name: 'Select INV-001' })
    ).toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: 'Select all rows' }));

    expect(
      screen.getByRole('checkbox', { name: 'Select all rows' })
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Select INV-002' })
    ).toBeChecked();
  });

  it('selects only the current page with a reusable selection header', async () => {
    const user = userEvent.setup();
    const onRowSelectionChange = vi.fn();

    setup({
      columns: [
        {
          accessorKey: 'id',
          cell: ({ row }) => (
            <DataTableSelectionCell
              checkboxAriaLabel={`Select ${row.original.id}`}
              row={row}
            >
              <div>{row.original.id}</div>
            </DataTableSelectionCell>
          ),
          header: ({ column, table }) => (
            <DataTableSelectionColumnHeader
              checkboxAriaLabel="Select all invoices"
              column={column}
              table={table}
              title="Invoice"
            />
          ),
          id: 'selection',
        },
      ],
      data: [
        ...data,
        {
          amount: '$75.00',
          id: 'INV-003',
          status: 'Overdue',
        },
      ],
      getRowId: (row) => row.id,
      onRowSelectionChange,
      pagination: {
        onPageChange: vi.fn(),
        page: 0,
        rowsPerPage: 2,
      },
      selectable: true,
    });

    await user.click(screen.getByRole('checkbox', { name: 'Select INV-001' }));

    expect(
      screen.getByRole('checkbox', { name: 'Select all invoices' })
    ).toHaveAttribute('aria-checked', 'mixed');

    await user.click(
      screen.getByRole('checkbox', { name: 'Select all invoices' })
    );

    expect(onRowSelectionChange).toHaveBeenLastCalledWith({
      'INV-001': true,
      'INV-002': true,
    });
    expect(
      screen.getByRole('checkbox', { name: 'Select INV-001' })
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Select INV-002' })
    ).toBeChecked();
    expect(
      screen.getByRole('checkbox', { name: 'Select all invoices' })
    ).toBeChecked();
  });

  it('keeps the reusable selection header clear for rows selected on another page', () => {
    setup({
      columns: [
        {
          accessorKey: 'id',
          cell: ({ row }) => (
            <DataTableSelectionCell
              checkboxAriaLabel={`Select ${row.original.id}`}
              row={row}
            >
              <div>{row.original.id}</div>
            </DataTableSelectionCell>
          ),
          header: ({ column, table }) => (
            <DataTableSelectionColumnHeader
              checkboxAriaLabel="Select all invoices"
              column={column}
              table={table}
              title="Invoice"
            />
          ),
          id: 'selection',
        },
      ],
      data: [
        ...data,
        {
          amount: '$75.00',
          id: 'INV-003',
          status: 'Overdue',
        },
      ],
      getRowId: (row) => row.id,
      pagination: {
        onPageChange: vi.fn(),
        page: 0,
        rowsPerPage: 2,
      },
      rowSelection: {
        'INV-003': true,
      },
      selectable: true,
    });

    const selectAllInvoices = screen.getByRole('checkbox', {
      name: 'Select all invoices',
    });

    expect(selectAllInvoices).not.toBeChecked();
    expect(selectAllInvoices).toHaveAttribute('aria-checked', 'false');
  });

  it('disables selection for rows excluded by getRowCanSelect', () => {
    setup({
      columns: [
        {
          accessorKey: 'id',
          cell: ({ row }) => (
            <Checkbox
              aria-label={`Select ${row.original.id}`}
              checked={row.getIsSelected()}
              disabled={!row.getCanSelect()}
              onCheckedChange={(checked) => row.toggleSelected(checked)}
            />
          ),
          header: 'Selection',
          id: 'selection',
        },
      ],
      getRowCanSelect: (row) => row.status !== 'Pending',
      selectable: true,
    });

    expect(
      screen.getByRole('checkbox', { name: 'Select INV-002' })
    ).toHaveAttribute('aria-disabled', 'true');
  });

  it('hides the reusable selection header checkbox when selection is disabled', () => {
    setup({
      columns: [
        {
          accessorKey: 'id',
          cell: ({ row }) => (
            <DataTableSelectionCell
              checkboxAriaLabel={`Select ${row.original.id}`}
              row={row}
            >
              <div>{row.original.id}</div>
            </DataTableSelectionCell>
          ),
          header: ({ column, table }) => (
            <DataTableSelectionColumnHeader
              checkboxAriaLabel="Select all rows"
              column={column}
              table={table}
              title="Selection"
            />
          ),
          id: 'selection',
        },
      ],
      selectable: false,
    });

    expect(
      screen.queryByRole('checkbox', { name: 'Select all rows' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('columnheader', { name: 'Selection' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('checkbox', { name: 'Select INV-001' })
    ).not.toBeInTheDocument();
  });

  it('hides the reusable row checkbox when a row cannot be selected', () => {
    setup({
      columns: [
        {
          accessorKey: 'id',
          cell: ({ row }) => (
            <DataTableSelectionCell
              checkboxAriaLabel={`Select ${row.original.id}`}
              row={row}
            >
              <div>{row.original.id}</div>
            </DataTableSelectionCell>
          ),
          header: 'Selection',
          id: 'selection',
        },
      ],
      getRowCanSelect: (row) => row.status !== 'Pending',
      selectable: true,
    });

    expect(
      screen.getByRole('checkbox', { name: 'Select INV-001' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('checkbox', { name: 'Select INV-002' })
    ).not.toBeInTheDocument();
  });

  it('updates row order when a sortable header toggles sorting', async () => {
    const user = userEvent.setup();

    setup({
      columns: [
        {
          accessorKey: 'amount',
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Amount" />
          ),
        },
      ],
      data: [
        {
          amount: '$300.00',
          id: 'INV-003',
          status: 'Unpaid',
        },
        {
          amount: '$100.00',
          id: 'INV-001',
          status: 'Paid',
        },
      ],
    });

    await user.click(screen.getByRole('button', { name: /amount/i }));

    const rows = screen.getAllByRole('row');

    expect(rows[1]).toHaveTextContent('$100.00');
    expect(rows[2]).toHaveTextContent('$300.00');
    expect(
      screen.getByRole('columnheader', { name: 'Amount' })
    ).toHaveAttribute('aria-sort', 'ascending');
  });

  it('preserves sorting when controlled built-in selection changes', async () => {
    const user = userEvent.setup();

    const SortableSelectionTable = () => {
      const [rowSelection, setRowSelection] =
        useState<DataTableRowSelectionState>({});
      const selection = useMemo(
        () => ({
          getRowCheckboxAriaLabel: (row: InvoiceRow) => `Select ${row.id}`,
          onRowSelectionChange: setRowSelection,
          rowSelection,
          selectAllCheckboxAriaLabel: 'Select all invoices',
        }),
        [rowSelection]
      );

      return (
        <DataTable
          ariaLabel="Sortable invoice table"
          columns={sortableColumns}
          data={sortableData}
          selection={selection}
        />
      );
    };

    render(<SortableSelectionTable />);

    await user.click(screen.getByRole('button', { name: /amount/i }));
    await user.click(screen.getByRole('checkbox', { name: 'Select INV-001' }));

    const rows = screen.getAllByRole('row');

    expect(rows[1]).toHaveTextContent('$100.00');
    expect(rows[2]).toHaveTextContent('$300.00');
    expect(
      screen.getByRole('columnheader', { name: 'Amount' })
    ).toHaveAttribute('aria-sort', 'ascending');
  });

  it('supports server-side sorting without locally reordering stale rows', async () => {
    const user = userEvent.setup();
    const onSortingChange = vi.fn();

    const ServerSortedTable = () => {
      const [sorting, setSorting] = useState<DataTableSortingState>([]);

      return (
        <DataTable
          ariaLabel="Server-sorted invoice table"
          columns={[
            {
              accessorKey: 'amount',
              header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Amount" />
              ),
            },
          ]}
          data={[
            {
              amount: '$300.00',
              id: 'INV-003',
              status: 'Unpaid',
            },
            {
              amount: '$100.00',
              id: 'INV-001',
              status: 'Paid',
            },
          ]}
          manualSorting
          onSortingChange={(nextSorting) => {
            setSorting(nextSorting);
            onSortingChange(nextSorting);
          }}
          sorting={sorting}
        />
      );
    };

    render(<ServerSortedTable />);

    await user.click(screen.getByRole('button', { name: /amount/i }));

    const rows = screen.getAllByRole('row');

    expect(rows[1]).toHaveTextContent('$300.00');
    expect(rows[2]).toHaveTextContent('$100.00');
    expect(onSortingChange).toHaveBeenCalledWith([
      {
        desc: false,
        id: 'amount',
      },
    ]);
    expect(
      screen.getByRole('columnheader', { name: 'Amount' })
    ).toHaveAttribute('aria-sort', 'ascending');
  });

  it('announces clearing sorting after a sortable header reaches descending order', async () => {
    const user = userEvent.setup();

    setup({
      columns: [
        {
          accessorKey: 'amount',
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Amount" />
          ),
        },
      ],
    });

    const sortButton = screen.getByRole('button', { name: /amount/i });

    await user.click(sortButton);
    await user.click(sortButton);

    expect(sortButton).toHaveAccessibleName(
      'Amount. sorted descending. Activate to clear sorting.'
    );
  });

  it('renders a static title when a helper-backed header is not sortable', () => {
    setup({
      columns: [
        {
          accessorKey: 'amount',
          enableSorting: false,
          header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Amount" />
          ),
        },
      ],
    });

    expect(
      screen.getByRole('columnheader', { name: 'Amount' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /amount/i })
    ).not.toBeInTheDocument();
  });
});
