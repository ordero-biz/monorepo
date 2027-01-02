import {
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
} from '@ordero/ui';
import type { InventoryCount } from '@/lib/domain/inventory-counts/types';
import { formatDate } from '@/lib/utils/formatDate';
import { InventoryCountStatusChip } from '../../shared/InventoryCountStatusChip';

export const columns: DataTableColumnDef<InventoryCount>[] = [
  {
    accessorKey: 'inventoryCountNumber',
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Count number" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{row.original.inventoryCountNumber}</DataTableCell>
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
        <InventoryCountStatusChip status={row.original.status} />
      </DataTableCell>
    ),
  },
  {
    accessorKey: 'startedAt',
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Started at" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        {row.original.startedAt ? formatDate(row.original.startedAt) : '-'}
      </DataTableCell>
    ),
  },
  {
    accessorKey: 'completedAt',
    enableSorting: false,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Completed at" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        {row.original.completedAt ? formatDate(row.original.completedAt) : '-'}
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
