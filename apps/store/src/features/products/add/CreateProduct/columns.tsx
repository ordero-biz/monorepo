import { DataTableCell, type DataTableColumnDef } from '@ordero/ui';
import { ProductVariantBarcodeField } from './ProductVariantBarcodeField';
import { ProductVariantNameField } from './ProductVariantNameField';
import { ProductVariantSkuField } from './ProductVariantSkuField';
import { ProductVariantStatusField } from './ProductVariantStatusField';
import { ProductVariantUnitOfMeasurementField } from './ProductVariantUnitOfMeasurementField';
import type { VariantCells } from './types';

export const getColumns = (
  cells: VariantCells
): DataTableColumnDef<number>[] => [
  {
    id: 'name',
    header: () => <DataTableCell>Variant name *</DataTableCell>,
    cell: ({ row }) => (
      <DataTableCell width="full">
        <ProductVariantNameField
          {...cells}
          index={row.original}
          clientId={String(row.original)}
        />
      </DataTableCell>
    ),
    meta: { minWidth: 'var(--space-20)' },
  },
  {
    id: 'sku',
    header: () => <DataTableCell>SKU *</DataTableCell>,
    cell: ({ row }) => (
      <DataTableCell width="full">
        <ProductVariantSkuField
          {...cells}
          index={row.original}
          clientId={String(row.original)}
        />
      </DataTableCell>
    ),
    meta: { minWidth: 'var(--space-20)' },
  },
  {
    id: 'barcode',
    header: () => <DataTableCell>Barcode *</DataTableCell>,
    cell: ({ row }) => (
      <DataTableCell width="full">
        <ProductVariantBarcodeField
          {...cells}
          index={row.original}
          clientId={String(row.original)}
        />
      </DataTableCell>
    ),
    meta: { minWidth: 'var(--space-20)' },
  },
  {
    id: 'unitOfMeasurement',
    header: () => <DataTableCell>Unit *</DataTableCell>,
    cell: ({ row }) => (
      <DataTableCell width="full">
        <ProductVariantUnitOfMeasurementField
          {...cells}
          index={row.original}
          clientId={String(row.original)}
        />
      </DataTableCell>
    ),
    meta: { minWidth: 'var(--space-20)' },
  },
  {
    id: 'status',
    header: () => <DataTableCell>Status after creation *</DataTableCell>,
    cell: ({ row }) => (
      <DataTableCell width="full">
        <ProductVariantStatusField
          {...cells}
          index={row.original}
          clientId={String(row.original)}
        />
      </DataTableCell>
    ),
    meta: { minWidth: 'var(--space-20)' },
  },
];
