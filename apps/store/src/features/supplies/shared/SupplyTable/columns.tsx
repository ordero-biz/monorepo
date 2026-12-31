import {
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
} from '@ordero/ui';
import { getSupplyDetailRoute } from '@/lib/client/routes';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import { TableLink } from '@/lib/components/TableCell';
import { formatDate } from '@/lib/utils/formatDate';
import type { CreateSupplyColumnsArgs, SupplyTableRow } from './types';

export const createSupplyColumns = <T extends SupplyTableRow>({
  contextColumns = [],
}: CreateSupplyColumnsArgs<T> = {}): DataTableColumnDef<T>[] => [
  {
    accessorKey: 'supplyNumber',
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Supply number" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <TableLink href={getSupplyDetailRoute(row.original.id)}>
          {row.original.supplyNumber}
        </TableLink>
      </DataTableCell>
    ),
  },
  {
    accessorKey: 'supplier.name',
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Supplier" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{row.original.supplier.name}</DataTableCell>
    ),
  },
  ...contextColumns,
  {
    accessorKey: 'supplierInvoiceNumber',
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Invoice number" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{row.original.supplierInvoiceNumber ?? '-'}</DataTableCell>
    ),
  },
  {
    accessorKey: 'totalPrice',
    enableSorting: false,
    meta: { align: 'left', wrap: 'nowrap' },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Supply value" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <span className="tabular-nums">
          <CurrencyValue currency="USD" value={row.original.totalPrice} />
        </span>
      </DataTableCell>
    ),
  },
  {
    accessorKey: 'createdAt',
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Created at" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{formatDate(row.original.createdAt)}</DataTableCell>
    ),
  },
];
