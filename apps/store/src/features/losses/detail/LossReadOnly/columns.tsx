import type { Localization } from '@ordero/localization';
import {
  Copy,
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
} from '@ordero/ui';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import { ProductExtendedTableCell } from '@/lib/components/TableCell';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossEntry, LossStatus } from '@/lib/domain/losses/types';

type GetColumnsArgs = {
  formatNumber: Localization['formatNumber'];
  status: LossStatus;
};

export const getColumns = ({
  formatNumber,
  status,
}: GetColumnsArgs): DataTableColumnDef<LossEntry>[] => [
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
        <Copy.Root>
          <span>{row.original.productVariant.barcode}</span>
          <Copy.Button
            copyLabel="Copy barcode"
            onClick={(event) => event.stopPropagation()}
            size="xs"
            value={row.original.productVariant.barcode}
          />
        </Copy.Root>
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
    id: 'quantity',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Quantity" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{formatNumber(row.original.quantity)}</DataTableCell>
    ),
  },
  {
    id: 'total',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Total" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        {status === LOSS_STATUS.COMPLETED &&
        typeof row.original.totalPrice === 'number' &&
        Number.isFinite(row.original.totalPrice) ? (
          <CurrencyValue currency="USD" value={row.original.totalPrice} />
        ) : (
          '-'
        )}
      </DataTableCell>
    ),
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
