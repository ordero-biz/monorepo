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
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import {
  type CollectionCellProps,
  CollectionRowActions,
  createCollectionCells,
} from '@/lib/components/EditableCollection';
import { ProductImagePlaceholder } from '@/lib/components/TableCell';
import {
  getUnitOfMeasurementLabel,
  getUnitOfMeasurementShortLabel,
} from '@/lib/domain/units-of-measurement/utils';
import type {
  SurplusTableRow as ProductRow,
  SurplusEntriesProps,
  SurplusEntryFormValues,
} from './types';
import {
  getSurplusEntryAmount,
  hasOnlyBlankSurplusEntry,
} from './utils/entries';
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
  const total = useSelector(store, (state) =>
    getSurplusEntryAmount(selectEntries(state)[index])
  );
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
      id: 'quantity',
      cell: ({ row }) => {
        const unit = row.original.productVariant?.unitOfMeasurement;

        return (
          <DataTableCell width="full">
            <div className="flex items-start gap-[var(--space-2)]">
              <div className="w-[88px] shrink-0">
                <QuantityCell {...cellProps(row)} />
              </div>
              {unit && (
                <span
                  className="mt-[var(--space-1)] whitespace-nowrap"
                  title={getUnitOfMeasurementLabel(unit)}
                >
                  <Typography color="text-secondary" variant="body2">
                    {getUnitOfMeasurementShortLabel(unit)}
                  </Typography>
                </span>
              )}
            </div>
          </DataTableCell>
        );
      },
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Quantity" />
      ),
      meta: { minWidth: 152 },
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
