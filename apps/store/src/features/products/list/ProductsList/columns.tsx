import { getProductDetailRoute } from '@/lib/client/routes';
import {
  ProductExtendedTableCell,
  TableLink,
  tableLinkUnderlineClassName,
} from '@/lib/components/TableCell';
import type {
  ProductGroup,
  ProductVariantListItem,
} from '@/lib/domain/products/types';
import { getUnitOfMeasurementLabel } from '@/lib/domain/units-of-measurement/utils';
import { formatDate } from '@/lib/utils/formatDate';
import {
  Copy,
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
  ImagePlaceholder,
} from '@/ui/index';
import { ProductStatusChip } from '../../shared/ProductStatusChip';

export const productGroupColumns: DataTableColumnDef<ProductGroup>[] = [
  {
    accessorKey: 'name',
    cell: ({ row }) => (
      <DataTableCell>
        <TableLink
          className="group inline-flex items-center gap-[var(--space-2)] hover:no-underline [@media(hover:none)]:no-underline"
          href={getProductDetailRoute(row.original.id)}
        >
          <ImagePlaceholder name={row.original.name} />
          <span
            className={`min-w-0 group-hover:underline ${tableLinkUnderlineClassName}`}
          >
            {row.original.name}
          </span>
        </TableLink>
      </DataTableCell>
    ),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Name" />
    ),
    meta: {
      width: '34%',
    },
  },
  {
    accessorKey: 'status',
    cell: ({ row }) => (
      <DataTableCell>
        <ProductStatusChip status={row.original.status} />
      </DataTableCell>
    ),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    meta: {
      width: '14%',
    },
  },
  {
    accessorKey: 'category.name',
    cell: ({ row }) => (
      <DataTableCell>{row.original.category.name}</DataTableCell>
    ),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Category" />
    ),
    meta: {
      width: '30%',
    },
  },
  {
    accessorKey: 'createdAt',
    cell: ({ row }) => (
      <DataTableCell>{formatDate(row.original.createdAt)}</DataTableCell>
    ),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Created at" />
    ),
    meta: {
      width: '22%',
    },
  },
];

export const productVariantColumns: DataTableColumnDef<ProductVariantListItem>[] =
  [
    {
      accessorKey: 'name',
      cell: ({ row }) => (
        <ProductExtendedTableCell
          href={getProductDetailRoute(row.original.product.id, row.original.id)}
          name={row.original.name}
          sku={row.original.sku}
        />
      ),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Name" />
      ),
      meta: {
        width: '28%',
      },
    },
    {
      accessorKey: 'status',
      cell: ({ row }) => (
        <DataTableCell>
          <ProductStatusChip status={row.original.status} />
        </DataTableCell>
      ),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Status" />
      ),
      meta: {
        width: '12%',
      },
    },
    {
      id: 'unitOfMeasurement',
      cell: ({ row }) => (
        <DataTableCell>
          {getUnitOfMeasurementLabel(row.original.unitOfMeasurement)}
        </DataTableCell>
      ),
      enableSorting: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Unit" />
      ),
      meta: {
        width: '12%',
      },
    },
    {
      accessorKey: 'barcode',
      cell: ({ row }) => (
        <DataTableCell>
          <Copy.Root>
            <span>{row.original.barcode}</span>
            <Copy.Button
              copyLabel="Copy barcode"
              onClick={(event) => event.stopPropagation()}
              size="xs"
              value={row.original.barcode}
            />
          </Copy.Root>
        </DataTableCell>
      ),
      enableSorting: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Barcode" />
      ),
      meta: {
        width: '16%',
      },
    },
    {
      accessorKey: 'product.name',
      cell: ({ row }) => (
        <DataTableCell>
          <TableLink
            emphasis="secondary"
            href={getProductDetailRoute(row.original.product.id)}
          >
            {row.original.product.name}
          </TableLink>
        </DataTableCell>
      ),
      enableSorting: false,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Product" />
      ),
      meta: {
        width: '18%',
        wrap: 'wrap',
      },
    },
    {
      accessorKey: 'createdAt',
      cell: ({ row }) => (
        <DataTableCell>{formatDate(row.original.createdAt)}</DataTableCell>
      ),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Created at" />
      ),
      meta: {
        width: '14%',
      },
    },
  ];
