import {
  Copy,
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
} from '@ordero/ui';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import {
  ProductExtendedTableCell,
  QuantityTableCell,
} from '@/lib/components/TableCell';
import type { SupplyEntry } from '@/lib/domain/supplies/types';

export const columns: DataTableColumnDef<SupplyEntry>[] = [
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
    id: 'quantity',
    meta: { wrap: 'nowrap' },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Quantity" />
    ),
    cell: ({ row }) => (
      <QuantityTableCell
        quantity={row.original.quantity}
        unitOfMeasurement={row.original.unitOfMeasurement}
      />
    ),
  },
  {
    id: 'unitPrice',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Unit price" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <CurrencyValue currency="USD" value={row.original.unitPrice} />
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
          value={row.original.quantity * row.original.unitPrice}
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
