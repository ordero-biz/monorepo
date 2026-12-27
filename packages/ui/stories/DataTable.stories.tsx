import type { Meta, StoryObj } from '@storybook/react-vite';
import type { CellContext, HeaderContext } from '@tanstack/react-table';
import { format, parseISO } from 'date-fns';
import { useCallback, useState } from 'react';
import { expect, within } from 'storybook/test';
import { Chip } from '@/ui/components/Chip';
import { Button } from '@/ui/components/Button';
import {
  DataTable,
  DataTableCell,
  DataTableColumnHeader,
  type DataTableColumnDef,
  type DataTableProps,
} from '@/ui/components/DataTable';
import { IconButton } from '@/ui/components/IconButton';
import { TextField } from '@/ui/components/TextField';
import { Typography } from '@/ui/components/Typography';
import { cn } from '@/ui/lib/utils';
import { MoreVertical } from 'lucide-react';

type ProductRow = {
  category: string;
  createdAt: string;
  id: string;
  name: string;
  price: number;
  publish: 'Draft' | 'Published';
  stockTone: 'error' | 'success' | 'warning';
  stockValue: number;
  stockWidth: string;
};

const rows: ProductRow[] = [
  {
    category: 'Shoes',
    createdAt: '2022-05-06',
    id: 'urban-explorer-sneakers',
    name: 'Urban Explorer Sneakers',
    price: 16.19,
    publish: 'Published',
    stockTone: 'success',
    stockValue: 72,
    stockWidth: '44.15%',
  },
  {
    category: 'Jacket',
    createdAt: '2022-08-07',
    id: 'classic-leather-loafers',
    name: 'Classic Leather Loafers',
    price: 35.71,
    publish: 'Published',
    stockTone: 'warning',
    stockValue: 12,
    stockWidth: '44.15%',
  },
  {
    category: 'Jean',
    createdAt: '2022-04-08',
    id: 'mountain-trekking-boots',
    name: 'Mountain Trekking Boots',
    price: 34.3,
    publish: 'Draft',
    stockTone: 'error',
    stockValue: 0,
    stockWidth: '44.15%',
  },
  {
    category: 'Shoes',
    createdAt: '2022-08-09',
    id: 'elegance-stiletto-heels',
    name: 'Elegance Stiletto Heels',
    price: 93.1,
    publish: 'Draft',
    stockTone: 'success',
    stockValue: 42,
    stockWidth: '44.15%',
  },
  {
    category: 'Jacket',
    createdAt: '2022-09-10',
    id: 'comfy-running-shoes',
    name: 'Comfy Running Shoes',
    price: 55.47,
    publish: 'Published',
    stockTone: 'success',
    stockValue: 22,
    stockWidth: '44.15%',
  },
  {
    category: 'Jean',
    createdAt: '2022-02-11',
    id: 'chic-ballet-flats',
    name: 'Chic Ballet Flats',
    price: 89.09,
    publish: 'Published',
    stockTone: 'success',
    stockValue: 22,
    stockWidth: '44.15%',
  },
  {
    category: 'Shoes',
    createdAt: '2022-01-12',
    id: 'vintage-oxford-shoes',
    name: 'Vintage Oxford Shoes',
    price: 44.39,
    publish: 'Published',
    stockTone: 'error',
    stockValue: 0,
    stockWidth: '44.15%',
  },
];

const getLastPage = ({
  count,
  rowsPerPage,
}: {
  count: number;
  rowsPerPage: number;
}) => Math.max(0, Math.ceil(count / rowsPerPage) - 1);

const formatCreatedAt = (value: string) => format(parseISO(value), 'dd MMM yyyy');

const formatPrice = (value: number) => `$${value.toFixed(2)}`;

const formatStockValue = (value: number) =>
  value === 0 ? 'Out of stock' : `${value} in stock`;

const stockToneClassNames = {
  error: {
    indicator: 'bg-[var(--error-main)]',
    track: 'bg-[var(--color-error-24)]',
  },
  success: {
    indicator: 'bg-[var(--success-main)]',
    track: 'bg-[var(--color-success-24)]',
  },
  warning: {
    indicator: 'bg-[var(--warning-main)]',
    track: 'bg-[var(--color-warning-24)]',
  },
} as const;

const publishToneClassNames = {
  Draft: 'bg-[var(--color-grey-16)] text-card-foreground',
  Published: 'bg-[var(--color-info-16)] text-swap-dark-light-info',
} as const;

const productColumnHeader = ({ column }: HeaderContext<ProductRow, unknown>) => (
  <DataTableColumnHeader column={column} title="Product" />
);

const productColumnCell = ({ row }: CellContext<ProductRow, unknown>) => (
  <div className="flex min-w-0 flex-1 items-center py-[var(--spacing-2)]">
    <div className="flex min-w-0 flex-1 flex-col items-start justify-center px-[var(--spacing-2)]">
      <p className="w-full text-card-foreground">{row.original.name}</p>
      <p className="w-full text-muted-foreground">{row.original.category}</p>
    </div>
  </div>
);

const renderTextCell = (value: string) => (
  <div className="flex items-center py-[var(--spacing-2)]">
    <div className="px-[var(--spacing-2)]">
      <p className="whitespace-nowrap text-card-foreground">{value}</p>
    </div>
  </div>
);

const renderLinkCell = (row: ProductRow) => (
  <DataTableCell>
    <a
      className="inline-flex max-w-full rounded-[var(--radius-sm)] text-swap-dark-light-primary outline-none transition-colors hover:text-swap-darker-lighter-primary hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      href={`/products/${row.id}`}
    >
      {row.name}
    </a>
  </DataTableCell>
);

const columns: DataTableColumnDef<ProductRow>[] = [
  {
    accessorKey: 'name',
    cell: productColumnCell,
    header: productColumnHeader,
  },
  {
    accessorKey: 'createdAt',
    cell: ({ row }) => renderTextCell(formatCreatedAt(row.original.createdAt)),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Create at" />
    ),
    meta: { wrap: 'nowrap' },
  },
  {
    accessorKey: 'stockValue',
    cell: ({ row }) => {
      const tone = stockToneClassNames[row.original.stockTone];

      return (
        <div className="flex items-center justify-end p-[var(--spacing-2)]">
          <div className="flex min-w-0 flex-1 flex-col items-start justify-center gap-[var(--spacing-1)]">
            <div
              aria-hidden="true"
              className={cn(
                'relative h-[6px] w-20 overflow-hidden rounded-[50px]',
                tone.track
              )}
            >
              <div
                className={cn('absolute inset-y-0 left-0 rounded-[50px]', tone.indicator)}
                style={{ width: row.original.stockWidth }}
              />
            </div>
            <Chip
              color={row.original.stockTone}
              size="s"
              variant="soft"
            >
              {formatStockValue(row.original.stockValue)}
            </Chip>
          </div>
        </div>
      );
    },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Stock" />
    ),
  },
  {
    accessorKey: 'price',
    cell: ({ row }) => renderTextCell(formatPrice(row.original.price)),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Price" />
    ),
    meta: { wrap: 'nowrap' },
  },
  {
    accessorKey: 'publish',
    cell: ({ row }) => (
      <div className="flex items-center p-[var(--spacing-2)]">
        <span
          className={cn(
            'inline-flex h-[var(--label-height)] min-w-[var(--label-min-width)] items-center justify-center rounded-[var(--label-radius)] px-[var(--label-px)] text-center text-[length:var(--label-size-desktop)] leading-[var(--label-line-height-desktop)] font-[var(--label-weight)]',
            publishToneClassNames[row.original.publish]
          )}
        >
          {row.original.publish}
        </span>
      </div>
    ),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Publish" />
    ),
    meta: {
      align: 'center',
      wrap: 'nowrap',
    },
  },
  {
    cell: ({ row }) => (
      <DataTableCell variant="actions">
        <IconButton
          aria-label={`Open actions for ${row.original.name}`}
          color="default"
          size="xs"
        >
          <MoreVertical />
        </IconButton>
      </DataTableCell>
    ),
    header: () => (
      <div className="w-full p-[var(--spacing-2)]">
        <span className="sr-only">Actions</span>
      </div>
    ),
    id: 'actions',
    meta: {
      align: 'right',
      wrap: 'nowrap',
    },
  },
];

const PaginatedDataTablePreview = (args: DataTableProps<ProductRow>) => {
  const initialPagination = args.pagination ?? {
    onPageChange: () => undefined,
    page: 0,
    rowsPerPage: 5,
  };
  const paginationCount = initialPagination.count ?? args.data.length;
  const [page, setPage] = useState(initialPagination.page);
  const [rowsPerPage, setRowsPerPage] = useState(
    initialPagination.rowsPerPage
  );

  return (
    <DataTable
      {...args}
      pagination={{
        ...initialPagination,
        count: paginationCount,
        onPageChange: (nextPage) => {
          setPage(nextPage);
          initialPagination.onPageChange(nextPage);
        },
        onRowsPerPageChange: (nextRowsPerPage, details) => {
          setRowsPerPage(nextRowsPerPage);
          setPage((currentPage) =>
            Math.min(
              currentPage,
              getLastPage({
                count: paginationCount,
                rowsPerPage: nextRowsPerPage,
              })
            )
          );
          initialPagination.onRowsPerPageChange?.(nextRowsPerPage, details);
        },
        page,
        rowsPerPage,
      }}
    />
  );
};

const meta = {
  title: 'Components/DataTable',
  component: DataTable<ProductRow>,
  tags: ['autodocs'],
  args: {
    ariaLabel: 'Products table',
    columns,
    data: rows,
    selectable: false,
  },
} satisfies Meta<typeof DataTable<ProductRow>>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const EditableCells: Story = {
  args: {
    data: rows.slice(0, 2),
    columns: [
      {
        id: 'name',
        header: () => <DataTableCell>Product name</DataTableCell>,
        cell: ({ row }) => (
          <DataTableCell width="full">
            <TextField
              aria-label={`Product name for row ${row.index + 1}`}
              defaultValue={row.original.name}
              size="s"
            />
          </DataTableCell>
        ),
        meta: { width: '70%' },
      },
      {
        id: 'category',
        header: () => <DataTableCell>Category</DataTableCell>,
        cell: ({ row }) => (
          <DataTableCell width="full">
            <TextField
              aria-label={`Category for row ${row.index + 1}`}
              defaultValue={row.original.category}
              size="s"
            />
          </DataTableCell>
        ),
        meta: { width: '30%' },
      },
    ],
  },
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    const name = canvas.getByRole('textbox', { name: 'Product name for row 1' });
    await userEvent.clear(name);
    await userEvent.type(name, 'Updated product');
    await expect(name).toHaveValue('Updated product');
  },
};

export const WithHeaderDescription: Story = {
  args: {
    header: (
      <div>
        <Typography variant="h5">Products ({rows.length})</Typography>
        <Typography variant="body2" color="text-secondary">
          Review product availability and pricing.
        </Typography>
      </div>
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('heading', { name: `Products (${rows.length})` })
    ).toBeVisible();
    await expect(
      canvas.getByRole('table', { name: 'Products table' })
    ).toBeVisible();
  },
};

export const WithHeader: Story = {
  args: {
    header: (
      <>
        <div className="flex items-center gap-[var(--spacing-1)]">
          <h2>Products</h2>
          <Chip size="s" variant="soft">{rows.length}</Chip>
        </div>
        <Button color="inherit" size="s">Export products</Button>
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: 'Products' })).toBeVisible();
    await expect(canvas.getByRole('button', { name: 'Export products' })).toBeVisible();
    await expect(canvas.getByRole('table', { name: 'Products table' })).toBeVisible();
  },
};

export const EmptyWithHeader: Story = {
  args: {
    data: [],
    header: <h2>Products (0)</h2>,
  },
};

const summaryColumns: DataTableColumnDef<ProductRow>[] = [
  {
    accessorKey: 'name',
    cell: productColumnCell,
    header: productColumnHeader,
  },
  {
    accessorKey: 'stockValue',
    cell: ({ row }) => <DataTableCell>{row.original.stockValue}</DataTableCell>,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Stock" />
    ),
    meta: { align: 'right', wrap: 'nowrap' },
  },
  {
    accessorKey: 'price',
    cell: ({ row }) => <DataTableCell>{formatPrice(row.original.price)}</DataTableCell>,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Price" />
    ),
    meta: { align: 'right', wrap: 'nowrap' },
  },
];

const totalPrice = rows.reduce((total, row) => total + row.price, 0);
const footerColumns: DataTableProps<ProductRow>['footerColumns'] = {
  name: <Typography variant="subtitle1">Totals</Typography>,
  price: <Typography variant="subtitle1">{formatPrice(totalPrice)}</Typography>,
  stockValue: rows.reduce((total, row) => total + row.stockValue, 0),
};

export const WithFooter: Story = {
  args: {
    columns: summaryColumns,
    footer: (
      <Typography variant="subtitle1">Total {formatPrice(totalPrice)}</Typography>
    ),
  },
};

export const WithFooterColumns: Story = {
  args: {
    columns: summaryColumns,
    footerColumns,
    selection: {
      getRowCheckboxAriaLabel: (row) => `Select ${row.name}`,
      selectAllCheckboxAriaLabel: 'Select all products',
    },
  },
};

export const WithBothFootersAndPagination: Story = {
  args: {
    columns: summaryColumns,
    footer: (
      <Typography color="text-secondary" variant="body2">
        Totals cover all {rows.length} products.
      </Typography>
    ),
    footerColumns,
    pagination: {
      onPageChange: () => undefined,
      page: 0,
      rowsPerPage: 5,
      rowsPerPageOptions: [5, 10, 25],
    },
  },
  render: (args) => <PaginatedDataTablePreview {...args} />,
};

export const EmptyWithFooterColumns: Story = {
  args: {
    columns: summaryColumns,
    data: [],
    footerColumns: { name: 'Totals', price: formatPrice(0), stockValue: 0 },
  },
};

export const WithCheckboxSelection: Story = {
  args: {
    selection: {
      getRowCheckboxAriaLabel: (row) => `Select ${row.name}`,
      selectAllCheckboxAriaLabel: 'Select all products',
    },
  },
};

const virtualProducts = Array.from({ length: 100 }, (_, index) => ({
  ...rows[index % rows.length],
  id: String(index + 1),
  name: `Product ${index + 1}`,
}));

// This preview uses uniform rows. The caller owns scroll position and measurement.
const VirtualizedPreview = (args: DataTableProps<ProductRow>) => {
  const [rowHeight, setRowHeight] = useState(48);
  const [scrollTop, setScrollTop] = useState(0);
  const measureRow = useCallback((row: HTMLTableRowElement | null) => {
    if (row?.dataset.index === '0' && row.offsetHeight) setRowHeight(row.offsetHeight);
  }, []);
  const first = Math.max(1, Math.floor(scrollTop / rowHeight) - 3);
  const last = args.data.length - 1;
  const indexes = last >= 0 ? [0] : [];
  for (let index = first; index < Math.min(last, first + 16); index++) {
    indexes.push(index);
  }
  if (last > 0) indexes.push(last);

  return (
    <div
      role="region"
      aria-label="Scrollable products"
      className="h-64 overflow-auto"
      tabIndex={0}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
    >
      <DataTable
        {...args}
        rowVirtualization={{
          measureRow,
          rows: indexes.map((index, position) => ({
            index,
            spacerHeightBefore:
              position === 0 ? 0 : (index - indexes[position - 1] - 1) * rowHeight,
          })),
        }}
      />
    </div>
  );
};

export const VirtualizedRows: Story = {
  args: {
    data: virtualProducts,
    columns: [
      {
        accessorKey: 'name',
        header: 'Product',
        cell: ({ row }) => renderTextCell(row.original.name),
      },
    ],
    getRowId: (row) => row.id,
    selection: {
      getRowCheckboxAriaLabel: (row) => `Select ${row.name}`,
      selectAllCheckboxAriaLabel: 'Select all products',
    },
  },
  render: (args) => <VirtualizedPreview {...args} />,
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    const viewport = canvas.getByRole('region', { name: 'Scrollable products' });
    await expect(canvas.getByRole('table')).toHaveAttribute('aria-rowcount', '101');
    await expect(canvas.queryByText('Product 50')).not.toBeInTheDocument();
    const selectAll = canvas.getByRole('checkbox', { name: 'Select all products' });
    await userEvent.click(selectAll);
    viewport.scrollTop = viewport.scrollHeight / 2 - viewport.clientHeight / 2;
    const middle = await canvas.findByRole('checkbox', { name: 'Select Product 50' });
    await expect(middle).toBeChecked();
    await expect(middle.closest('tr')).toHaveAttribute('aria-rowindex', '51');
    viewport.scrollTop = 0;
    await userEvent.click(selectAll);
  },
};

export const WithPagination: Story = {
  args: {
    pagination: {
      onPageChange: () => undefined,
      page: 0,
      rowsPerPage: 5,
      rowsPerPageOptions: [5, 10, 25],
    },
  },
  render: (args) => <PaginatedDataTablePreview {...args} />,
};

export const Empty: Story = {
  args: {
    data: [],
    emptyMessage: 'No matching products found.',
  },
};

export const WarningRows: Story = {
  args: {
    getRowTone: (row) => row.publish === 'Draft' ? 'warning' : 'default',
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const warning = canvas.getByRole('row', { name: /Mountain Trekking Boots/ });
    const normal = canvas.getByRole('row', { name: /Urban Explorer Sneakers/ });
    await expect(warning).toBeVisible();
    await expect(getComputedStyle(warning).backgroundColor).not.toBe(getComputedStyle(normal).backgroundColor);
  },
};

export const WithLinkCell: Story = {
  args: {
    columns: [
      {
        accessorKey: 'name',
        cell: ({ row }) => renderLinkCell(row.original),
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Product" />
        ),
      },
      {
        accessorKey: 'createdAt',
        cell: ({ row }) =>
          renderTextCell(formatCreatedAt(row.original.createdAt)),
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Create at" />
        ),
        meta: { wrap: 'nowrap' },
      },
      {
        accessorKey: 'price',
        cell: ({ row }) => renderTextCell(formatPrice(row.original.price)),
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Price" />
        ),
        meta: { wrap: 'nowrap' },
      },
    ],
    selectable: false,
  },
};

export const ExpandableRows: Story = {
  args: {
    getRowId: row => row.id,
    selection: { getRowCheckboxAriaLabel: row => `Select ${row.name}` },
    rowDetails: {
      getLabel: row => row.name,
      render: row => <Typography variant="body2">Category: {row.category}</Typography>,
    },
  },
  play: async ({ canvasElement, userEvent }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole('button', { name: `Show details: ${rows[0].name}` });
    await userEvent.click(toggle);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByRole('region', { name: rows[0].name })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: `Show details: ${rows[1].name}` }));
    await expect(canvas.getByRole('region', { name: rows[0].name })).toBeVisible();
    await expect(canvas.getByRole('region', { name: rows[1].name })).toBeVisible();
  },
};
