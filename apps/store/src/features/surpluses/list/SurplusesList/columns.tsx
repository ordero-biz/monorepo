import {
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
} from '@ordero/ui';
import Link from 'next/link';
import { getSurplusDetailRoute } from '@/lib/client/routes';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import type { Surplus } from '@/lib/domain/surpluses/types';
import { formatDate } from '@/lib/utils/formatDate';
import { SurplusStatusChip } from '../../shared/SurplusStatusChip';

export const columns: DataTableColumnDef<Surplus>[] = [
  {
    accessorKey: 'surplusNumber',
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Surplus number" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <Link
          className="rounded-[var(--radius-sm)] font-600 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          href={getSurplusDetailRoute(row.original.id)}
        >
          {row.original.surplusNumber}
        </Link>
      </DataTableCell>
    ),
  },
  {
    accessorKey: 'warehouse.name',
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Warehouse" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{row.original.warehouse.name}</DataTableCell>
    ),
  },
  {
    accessorKey: 'status',
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <SurplusStatusChip status={row.original.status} />
      </DataTableCell>
    ),
  },
  {
    accessorKey: 'totalPrice',
    meta: { align: 'left', wrap: 'nowrap' },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Surplus value" />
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
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Created at" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{formatDate(row.original.createdAt)}</DataTableCell>
    ),
  },
];
