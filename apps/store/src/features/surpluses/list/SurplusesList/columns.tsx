import {
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
} from '@ordero/ui';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import type { Surplus } from '@/lib/domain/surpluses/types';
import { formatDate } from '@/lib/utils/formatDate';
import { Typography } from '@/ui/index';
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
        <div className="flex flex-col gap-[var(--space-0-5)]">
          <Typography variant="subtitle2">
            {row.original.surplusNumber}
          </Typography>
          {row.original.comment ? (
            <Typography color="text-secondary" variant="body2">
              {row.original.comment}
            </Typography>
          ) : null}
        </div>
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
    accessorKey: 'totalPrice',
    enableSorting: false,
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
