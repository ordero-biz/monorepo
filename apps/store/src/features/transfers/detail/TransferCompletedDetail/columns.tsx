import type { Localization } from '@ordero/localization';
import {
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
} from '@ordero/ui';
import { ProductExtendedTableCell } from '@/lib/components/TableCell';
import type { TransferEntry } from '@/lib/domain/transfers/types';
import {
  getReceivedDifference,
  TransferReceivedDifference,
} from '../TransferReceivedDifference';

type GetColumnsArgs = {
  formatNumber: Localization['formatNumber'];
};

export const getColumns = ({
  formatNumber,
}: GetColumnsArgs): DataTableColumnDef<TransferEntry>[] => [
  {
    id: 'product',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Product" />
    ),
    cell: ({ row }) => (
      <ProductExtendedTableCell
        name={row.original.productVariant.name}
        sku={row.original.productVariant.sku}
      />
    ),
  },
  {
    id: 'barcode',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Barcode" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        {row.original.productVariant.barcode || '-'}
      </DataTableCell>
    ),
  },
  {
    id: 'unit',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Unit" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        {row.original.unitOfMeasurement.name}
        {row.original.unitOfMeasurement.symbol
          ? ` (${row.original.unitOfMeasurement.symbol})`
          : ''}
      </DataTableCell>
    ),
  },
  {
    id: 'sent',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Sent" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{formatNumber(row.original.quantity)}</DataTableCell>
    ),
    meta: { align: 'right', wrap: 'nowrap' },
  },
  {
    id: 'received',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Received" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        {row.original.receivedQuantity === null
          ? '-'
          : formatNumber(row.original.receivedQuantity)}
      </DataTableCell>
    ),
    meta: { align: 'right', wrap: 'nowrap' },
  },
  {
    id: 'difference',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Difference" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <TransferReceivedDifference
          difference={getReceivedDifference(
            row.original.quantity,
            row.original.receivedQuantity ?? undefined
          )}
        />
      </DataTableCell>
    ),
    meta: { align: 'right', wrap: 'nowrap' },
  },
  {
    id: 'comment',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Comment" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{row.original.comment || '-'}</DataTableCell>
    ),
  },
];
