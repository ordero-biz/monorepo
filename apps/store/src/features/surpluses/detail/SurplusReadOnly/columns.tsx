import type { Localization } from '@ordero/localization';
import {
  Copy,
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
} from '@ordero/ui';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import { ProductExtendedTableCell } from '@/lib/components/TableCell';
import type { SurplusEntry } from '@/lib/domain/surpluses/types';

type GetColumnsArgs = {
  formatNumber: Localization['formatNumber'];
};

export const getColumns = ({
  formatNumber,
}: GetColumnsArgs): DataTableColumnDef<SurplusEntry>[] => [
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
    cell: ({ row }) => {
      const { barcode } = row.original.productVariant;

      if (!barcode) {
        return <DataTableCell>-</DataTableCell>;
      }

      return (
        <DataTableCell>
          <Copy.Root>
            <span>{barcode}</span>
            <Copy.Button
              copyLabel="Copy barcode"
              onClick={(event) => event.stopPropagation()}
              size="xs"
              value={barcode}
            />
          </Copy.Root>
        </DataTableCell>
      );
    },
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
    id: 'unitCost',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Unit price" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <CurrencyValue currency="USD" value={row.original.unitCost} />
      </DataTableCell>
    ),
  },
  {
    id: 'total',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Total" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <CurrencyValue
          currency="USD"
          value={row.original.quantity * row.original.unitCost}
        />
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
