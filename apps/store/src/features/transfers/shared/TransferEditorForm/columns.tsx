import {
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
  IconButton,
  ImagePlaceholder,
  NumericField,
  TextField,
  Typography,
} from '@ordero/ui';
import { ArrowUpToLine } from 'lucide-react';
import { createContext, use } from 'react';
import { WarehouseProductsAsyncCombobox } from '@/features/warehouses/shared/WarehouseProductsAsyncCombobox';
import {
  type CollectionCellProps,
  CollectionRowActions,
  createCollectionCells,
} from '@/lib/components/EditableCollection';
import { ProductImagePlaceholder } from '@/lib/components/TableCell';
import { getUnitOfMeasurementLabel } from '@/lib/domain/units-of-measurement/utils';
import type {
  TransferTableRow as ProductRow,
  TransferEntriesProps,
  TransferEntryFormValues,
} from './types';
import { hasOnlyBlankTransferEntry } from './utils/entries';
import { selectErrors } from './utils/entryCollection';

type State = TransferEntriesProps['form']['state'];
type Args = CollectionCellProps<State, TransferEntryFormValues> & {
  onDeleteEntry: (clientId: string) => void;
};
const selectEntries = (state: State) => state.values.transferEntries;
const selectDeleteDisabled = (state: State) =>
  hasOnlyBlankTransferEntry(selectEntries(state));
const createEntryCell = createCollectionCells({
  name: 'transferEntries',
  selectEntries,
  selectErrors,
});

export const StockContext = createContext<{
  warehouseId: number | null;
  entries: readonly ProductRow[];
  pickedKeys: ReadonlySet<string>;
}>({ warehouseId: null, entries: [], pickedKeys: new Set() });

const ProductCell = createEntryCell('stockItem', ({ index, ...control }) => {
  const { warehouseId, pickedKeys } = use(StockContext);
  return (
    <WarehouseProductsAsyncCombobox
      {...control}
      aria-label={`Product for row ${index + 1}`}
      invalid={Boolean(control.errorText)}
      pickedProductKeys={pickedKeys}
      warehouseId={warehouseId}
      placeholder={
        warehouseId === null ? 'Select a source warehouse first' : undefined
      }
      required
      size="s"
    />
  );
});

const QuantityCell = createEntryCell('quantity', ({ index, ...control }) => {
  const available = use(StockContext).entries[index]?.stockItem?.available;
  return (
    <div className="w-0 min-w-full">
      <NumericField
        {...control}
        aria-label={`Quantity for row ${index + 1}`}
        endAdornment={
          available === undefined || available <= 0 ? undefined : (
            <IconButton
              aria-label={`Use all available for row ${index + 1}`}
              disabled={control.disabled || control.value === available}
              onClick={() => control.onValueChange(available)}
              size="xs"
              title="Use all available"
              type="button"
            >
              <ArrowUpToLine aria-hidden="true" />
            </IconButton>
          )
        }
        invalid={Boolean(control.errorText)}
        maxFractionDigits={3}
        required
        size="s"
      />
    </div>
  );
});
const CommentCell = createEntryCell('comment', ({ index, ...control }) => (
  <TextField
    {...control}
    invalid={Boolean(control.errorText)}
    aria-label={`Comment for row ${index + 1}`}
    size="s"
  />
));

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
        const selectedProductName = row.original.stockItem?.productVariant.name;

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
      meta: { minWidth: 352 },
    },
    {
      id: 'barcode',
      cell: ({ row }) => (
        <DataTableCell>
          <Typography variant="body2">
            {row.original.stockItem?.productVariant.barcode || '—'}
          </Typography>
        </DataTableCell>
      ),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Barcode" />
      ),
      meta: { minWidth: 120, wrap: 'nowrap' },
    },
    {
      id: 'unit',
      cell: ({ row }) => (
        <DataTableCell>
          <Typography variant="body2">
            {row.original.stockItem
              ? getUnitOfMeasurementLabel(
                  row.original.stockItem.unitOfMeasurement
                )
              : '—'}
          </Typography>
        </DataTableCell>
      ),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Unit" />
      ),
      meta: { minWidth: 120, wrap: 'nowrap' },
    },
    {
      id: 'available',
      cell: ({ row }) => (
        <DataTableCell>
          <Typography variant="body2">
            {row.original.stockItem?.available ?? '—'}
          </Typography>
        </DataTableCell>
      ),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Available" />
      ),
      meta: { minWidth: 100, wrap: 'nowrap' },
    },
    {
      id: 'quantity',
      cell: ({ row }) => (
        <DataTableCell width="full">
          <QuantityCell {...cellProps(row)} />
        </DataTableCell>
      ),
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title="Quantity to transfer" />
      ),
      meta: { width: 160, wrap: 'nowrap' },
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
      meta: { minWidth: 195 },
    },
    {
      id: 'actions',
      cell: ({ row }) => (
        <DataTableCell variant="actions">
          <CollectionRowActions
            store={store}
            label={
              row.original.stockItem?.productVariant.name || 'transfer entry'
            }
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
