import {
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
} from '@ordero/ui';
import { getTransferDetailRoute } from '@/lib/client/routes';
import { TableLink } from '@/lib/components/TableCell';
import { formatDate } from '@/lib/utils/formatDate';
import { TransferStatusChip } from '../TransferStatusChip';
import type { CreateTransferColumnsArgs, TransferTableRow } from './types';

export const createTransferColumns = <T extends TransferTableRow>({
  contextColumns = [],
}: CreateTransferColumnsArgs<T> = {}): DataTableColumnDef<T>[] => [
  {
    accessorKey: 'transferNumber',
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Transfer number" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <TableLink href={getTransferDetailRoute(row.original.id)}>
          {row.original.transferNumber}
        </TableLink>
      </DataTableCell>
    ),
  },
  ...contextColumns,
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Status" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <TransferStatusChip status={row.original.status} />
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
