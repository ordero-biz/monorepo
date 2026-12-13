import {
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
} from '@ordero/ui';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { Loss } from '@/lib/domain/losses/types';
import { formatDate } from '@/lib/utils/formatDate';
import { Typography } from '@/ui/index';
import { LossStatusChip } from '../../shared/LossStatusChip';

export const columns: DataTableColumnDef<Loss>[] = [
  {
    accessorKey: 'lossNumber',
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Loss number" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <Typography variant="subtitle2">
          {row.original.lossNumber || '-'}
        </Typography>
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
      <DataTableCell>{row.original.warehouse?.name || '-'}</DataTableCell>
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
        <LossStatusChip status={row.original.status} />
      </DataTableCell>
    ),
  },
  {
    accessorKey: 'totalPrice',
    meta: { align: 'left', wrap: 'nowrap' },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Loss value" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        {/* The backend values a loss from inventory lots only on completion. */}
        {row.original.status === LOSS_STATUS.COMPLETED &&
        typeof row.original.totalPrice === 'number' &&
        Number.isFinite(row.original.totalPrice) ? (
          <span className="tabular-nums">
            <CurrencyValue currency="USD" value={row.original.totalPrice} />
          </span>
        ) : (
          '-'
        )}
      </DataTableCell>
    ),
  },
  {
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Created at" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        {row.original.createdAt ? formatDate(row.original.createdAt) : '-'}
      </DataTableCell>
    ),
  },
];
