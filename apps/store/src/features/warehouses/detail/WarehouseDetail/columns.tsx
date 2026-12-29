import {
  Copy,
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
} from '@ordero/ui';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import { ProductExtendedTableCell } from '@/lib/components/TableCell';
import type { WarehouseStockItem } from '@/lib/domain/warehouses/types';

export const columns: DataTableColumnDef<WarehouseStockItem>[] = [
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
    meta: { align: 'right', wrap: 'nowrap' },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Quantity" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <span className="tabular-nums">{row.original.quantity}</span>
      </DataTableCell>
    ),
  },
  {
    id: 'total',
    meta: { align: 'right', wrap: 'nowrap' },
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Stock value" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <span className="tabular-nums">
          <CurrencyValue currency="USD" value={row.original.totalPrice} />
        </span>
      </DataTableCell>
    ),
  },
];
