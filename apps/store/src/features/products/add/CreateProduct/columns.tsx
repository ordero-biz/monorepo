import { DataTableCell, type DataTableColumnDef, TextField } from '@ordero/ui';
import { ProductUnitOfMeasurementCombobox } from '../../shared/ProductUnitOfMeasurementCombobox';
import { ProductVariantStatusField } from './ProductVariantStatusField';
import type { ReviewVariant, VariantCells } from './types';
import { variantControlId } from './utils/productVariantErrorRecovery';
import { createVariantCell } from './variantCells';

type VariantRow = Pick<ReviewVariant, 'clientId'>;

const ProductVariantNameField = createVariantCell(
  'name',
  ({ index, ...control }) => (
    <TextField
      {...control}
      id={variantControlId(index, 'name')}
      aria-label={`Variant name for variant ${index + 1}`}
      invalid={Boolean(control.errorText)}
      required
      size="s"
    />
  )
);

const ProductVariantSkuField = createVariantCell(
  'sku',
  ({ index, ...control }) => (
    <TextField
      {...control}
      id={variantControlId(index, 'sku')}
      aria-label={`SKU for variant ${index + 1}`}
      invalid={Boolean(control.errorText)}
      required
      size="s"
    />
  )
);

const ProductVariantBarcodeField = createVariantCell(
  'barcode',
  ({ index, ...control }) => (
    <TextField
      {...control}
      id={variantControlId(index, 'barcode')}
      aria-label={`Barcode for variant ${index + 1}`}
      invalid={Boolean(control.errorText)}
      required
      size="s"
    />
  )
);

const ProductVariantUnitOfMeasurementField = createVariantCell(
  'unitOfMeasurement',
  ({ index, ...control }) => (
    <ProductUnitOfMeasurementCombobox
      {...control}
      id={variantControlId(index, 'unitOfMeasurement')}
      aria-label={`Unit of measurement for variant ${index + 1}`}
      invalid={Boolean(control.errorText)}
      placeholder="Select unit"
      required
      size="s"
    />
  )
);

export const getColumns = (
  cells: VariantCells
): DataTableColumnDef<VariantRow>[] => {
  const cellProps = (row: { index: number; original: VariantRow }) => ({
    ...cells,
    index: row.index,
    clientId: row.original.clientId,
  });
  return [
    {
      id: 'name',
      header: () => <DataTableCell>Variant name *</DataTableCell>,
      cell: ({ row }) => (
        <DataTableCell width="full">
          <ProductVariantNameField {...cellProps(row)} />
        </DataTableCell>
      ),
      meta: { minWidth: 'var(--space-20)' },
    },
    {
      id: 'sku',
      header: () => <DataTableCell>SKU *</DataTableCell>,
      cell: ({ row }) => (
        <DataTableCell width="full">
          <ProductVariantSkuField {...cellProps(row)} />
        </DataTableCell>
      ),
      meta: { minWidth: 'var(--space-20)' },
    },
    {
      id: 'barcode',
      header: () => <DataTableCell>Barcode *</DataTableCell>,
      cell: ({ row }) => (
        <DataTableCell width="full">
          <ProductVariantBarcodeField {...cellProps(row)} />
        </DataTableCell>
      ),
      meta: { minWidth: 'var(--space-20)' },
    },
    {
      id: 'unitOfMeasurement',
      header: () => <DataTableCell>Unit *</DataTableCell>,
      cell: ({ row }) => (
        <DataTableCell width="full">
          <ProductVariantUnitOfMeasurementField {...cellProps(row)} />
        </DataTableCell>
      ),
      meta: { minWidth: 'var(--space-20)' },
    },
    {
      id: 'status',
      header: () => <DataTableCell>Status after creation *</DataTableCell>,
      cell: ({ row }) => (
        <DataTableCell width="full">
          <ProductVariantStatusField {...cellProps(row)} />
        </DataTableCell>
      ),
      meta: { minWidth: 'var(--space-20)' },
    },
  ];
};
