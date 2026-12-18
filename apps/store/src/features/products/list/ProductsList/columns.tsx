import Link from 'next/link';
import { getProductDetailRoute } from '@/lib/client/routes';
import { ProductExtendedTableCell } from '@/lib/components/TableCell';
import type { ProductGroup, ProductVariant } from '@/lib/domain/products/types';
import { formatDate } from '@/lib/utils/formatDate';
import {
  Copy,
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
  ImagePlaceholder,
} from '@/ui/index';
import { ProductStatusChip } from '../../shared/ProductStatusChip';

const getProductVariantAttributesText = (productVariant: ProductVariant) => {
  const attributes = productVariant.productVariantAttributeValues.map(
    ({ attribute, attributeValue }) =>
      `${attribute.name}: ${attributeValue.name}`
  );

  return attributes.length > 0 ? attributes.join(', ') : '-';
};

export const productGroupColumns: DataTableColumnDef<ProductGroup>[] = [
  {
    accessorKey: 'name',
    cell: ({ row }) => (
      <DataTableCell>
        <Link
          className="group inline-flex max-w-full items-center gap-[var(--space-2)] rounded-[var(--radius-sm)] font-600 outline-none transition-colors hover:text-[var(--color-text-body)] focus-visible:ring-2 focus-visible:ring-ring"
          href={getProductDetailRoute(row.original.id)}
        >
          <ImagePlaceholder name={row.original.name} />
          <span className="min-w-0 group-hover:underline">
            {row.original.name}
          </span>
        </Link>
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

export const productVariantColumns: DataTableColumnDef<ProductVariant>[] = [
  {
    accessorKey: 'name',
    cell: ({ row }) => (
      <ProductExtendedTableCell
        name={row.original.name}
        sku={row.original.sku}
      />
    ),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Name" />
    ),
    meta: {
      width: '30%',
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
    id: 'attributes',
    cell: ({ row }) => (
      <DataTableCell>
        {getProductVariantAttributesText(row.original)}
      </DataTableCell>
    ),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Attributes" />
    ),
    meta: {
      width: '28%',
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
