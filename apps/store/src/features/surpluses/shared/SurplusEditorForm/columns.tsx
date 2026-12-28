import {
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
  ImagePlaceholder,
  NumericField,
  TextField,
  Typography,
} from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
import { ProductVariantsAsyncCombobox } from '@/features/products/shared/ProductVariantsAsyncCombobox';
import { UnitsOfMeasurementAsyncCombobox } from '@/features/units-of-measurement/shared/UnitsOfMeasurementAsyncCombobox';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import {
  type CollectionCellProps,
  CollectionRowActions,
  createCollectionCells,
} from '@/lib/components/EditableCollection';
import { ProductImagePlaceholder } from '@/lib/components/TableCell';
import type {
  SurplusTableRow as ProductRow,
  SurplusEntriesProps,
  SurplusEntryFormValues,
} from './types';
import { hasOnlyBlankSurplusEntry } from './utils/entries';
import { selectErrors } from './utils/entryCollection';

type State = SurplusEntriesProps['form']['state'];
type Args = CollectionCellProps<State, SurplusEntryFormValues> & {
  onDeleteEntry: (clientId: string) => void;
};
const selectEntries = (state: State) => state.values.surplusEntries;
const selectDeleteDisabled = (state: State) =>
  hasOnlyBlankSurplusEntry(selectEntries(state));
const createEntryCell = createCollectionCells({
  name: 'surplusEntries',
  selectEntries,
  selectErrors,
});
const ProductCell = createEntryCell(
  'productVariant',
  ({ index, ...control }) => (
    <ProductVariantsAsyncCombobox
      {...control}
      aria-label={`Product for row ${index + 1}`}
      invalid={Boolean(control.errorText)}
      required
      size="s"
    />
  )
);

const UnitCell = createEntryCell(
  'unitOfMeasurement',
  ({ index, ...control }) => (
    <UnitsOfMeasurementAsyncCombobox
      {...control}
      aria-label={`Unit for row ${index + 1}`}
      invalid={Boolean(control.errorText)}
      required
      size="s"
    />
  )
);

const QuantityCell = createEntryCell('quantity', ({ index, ...control }) => (
  <NumericField
    {...control}
    aria-label={`Quantity for row ${index + 1}`}
    invalid={Boolean(control.errorText)}
    maxFractionDigits={3}
    required
    size="s"
  />
));

const PriceCell = createEntryCell('unitCost', ({ index, ...control }) => (
  <NumericField
    {...control}
    aria-label={`Unit price for row ${index + 1}`}
    invalid={Boolean(control.errorText)}
    required
    size="s"
  />
));

const CommentCell = createEntryCell('comment', ({ index, ...control }) => (
  <TextField
    {...control}
    invalid={Boolean(control.errorText)}
    aria-label={`Comment for row ${index + 1}`}
    size="s"
  />
));

const RowTotal = ({
  store,
  index,
}: Pick<Args, 'store'> & { index: number }) => {
  const total = useSelector(store, (state) => {
    const entry = selectEntries(state)[index];
    const amount = Number(entry?.quantity) * Number(entry?.unitCost);
    return Number.isFinite(amount) ? amount : 0;
  });
  return <CurrencyValue currency="USD" value={total} />;
};
export const getColumns = ({
  blurredFields,
  store,
  onEdit,
  onDeleteEntry,
}: Args): DataTableColumnDef<ProductRow>[] => {
  const cellProps = (row: { index: number; original: ProductRow }) => ({
    store,
    blurredFields,
    onEdit,
    index: row.index,
    clientId: row.original.clientId,
  });
  return [
    {
      id: 'product',
      cell: ({ row }) => {
        const selectedProductName = row.original.productVariant?.name;

        return (
          <DataTableCell width="full">
            <div className="flex w-full items-center gap-[var(--space-2)]">
              {selectedProductName ? (
                <ImagePlaceholder name={selectedProductName} />
              ) : (
                <ProductImagePlaceholder />
              )}
              <div className="min-w-0 flex-1">
                <ProductCell {...cellProps(row)} />
              </div>
            </div>
          </DataTableCell>
        );
      },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Product" />
      ),
      meta: { minWidth: 280 },
    },
    {
      id: 'unit',
      cell: ({ row }) => {
        return (
          <DataTableCell width="full">
            <UnitCell {...cellProps(row)} />
          </DataTableCell>
        );
      },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Unit" />
      ),
      meta: { minWidth: 136 },
    },
    {
      id: 'quantity',
      cell: ({ row }) => (
        <DataTableCell width="full">
          <QuantityCell {...cellProps(row)} />
        </DataTableCell>
      ),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Quantity" />
      ),
      meta: { minWidth: 104 },
    },
    {
      id: 'unitCost',
      cell: ({ row }) => (
        <DataTableCell width="full">
          <PriceCell {...cellProps(row)} />
        </DataTableCell>
      ),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Unit price" />
      ),
      meta: { minWidth: 112 },
    },
    {
      id: 'total',
      cell: ({ row }) => (
        <DataTableCell>
          <Typography variant="body2">
            <RowTotal store={store} index={row.index} />
          </Typography>
        </DataTableCell>
      ),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Total" />
      ),
      meta: { minWidth: 88, wrap: 'nowrap' },
    },
    {
      id: 'comment',
      cell: ({ row }) => (
        <DataTableCell width="full">
          <CommentCell {...cellProps(row)} />
        </DataTableCell>
      ),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Comment" />
      ),
      meta: { minWidth: 144 },
    },
    {
      id: 'actions',
      cell: ({ row }) => (
        <DataTableCell variant="actions">
          <CollectionRowActions
            store={store}
            label={row.original.productVariant?.name || 'surplus entry'}
            selectDeleteDisabled={selectDeleteDisabled}
            onDelete={() => onDeleteEntry(row.original.clientId)}
          />
        </DataTableCell>
      ),
      header: () => null,
      meta: { align: 'right', width: 48 },
    },
  ];
};
