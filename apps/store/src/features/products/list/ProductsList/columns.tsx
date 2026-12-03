import Link from 'next/link';
import { getProductDetailRoute } from '@/lib/client/routes';
import { ProductImageTableCell } from '@/lib/components/TableCell';
import type { ProductGroup, ProductVariant } from '@/lib/domain/products/types';
import { formatDate } from '@/lib/utils/formatDate';
import {
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
} from '@/ui/index';

const getProductVariantAttributesText = (productVariant: ProductVariant) => {
  const attributes = productVariant.productVariantAttributeValues.map(
    ({ attribute, attributeValue }) =>
      `${attribute.name}: ${attributeValue.name}`
  );

  return attributes.length > 0 ? attributes.join(', ') : '-';
};

export const productGroupColumns: DataTableColumnDef<ProductGroup>[] = [
  {
    id: 'image',
    cell: () => <ProductImageTableCell />,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Image" />
    ),
    meta: { width: 64, wrap: 'nowrap' },
  },
  {
    accessorKey: 'name',
    cell: ({ row }) => (
      <DataTableCell>
        <Link
          className="w-full rounded-[var(--radius-sm)] font-semibold outline-none transition-colors hover:text-[var(--color-text-body)] hover:underline"
          href={getProductDetailRoute(row.original.id)}
        >
          {row.original.name}
        </Link>
      </DataTableCell>
    ),
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Name" />
    ),
    meta: {
      width: '40%',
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
      width: '34%',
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
      width: '26%',
    },
  },
];

export const productVariantColumns: DataTableColumnDef<ProductVariant>[] = [
  {
    id: 'image',
    cell: () => <ProductImageTableCell />,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Image" />
    ),
    meta: { width: 64, wrap: 'nowrap' },
  },
  {
    accessorKey: 'name',
    cell: ({ row }) => <DataTableCell>{row.original.name}</DataTableCell>,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Name" />
    ),
    meta: {
      width: '26%',
    },
  },
  {
    accessorKey: 'sku',
    cell: ({ row }) => <DataTableCell>{row.original.sku}</DataTableCell>,
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="SKU" />
    ),
    meta: {
      width: '14%',
    },
  },
  {
    accessorKey: 'barcode',
    cell: ({ row }) => <DataTableCell>{row.original.barcode}</DataTableCell>,
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Barcode" />
    ),
    meta: {
      width: '14%',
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
      width: '30%',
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
      width: '10%',
    },
  },
];
