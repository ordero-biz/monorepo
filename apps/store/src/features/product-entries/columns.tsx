import {
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
  ImagePlaceholder,
  Menu,
  NumericField,
  TextField,
  Typography,
} from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
import { EllipsisVertical, Trash2 } from 'lucide-react';
import { memo, type ReactNode } from 'react';
import { ProductVariantsAsyncCombobox } from '@/features/products/shared/ProductVariantsAsyncCombobox';
import { UnitsOfMeasurementAsyncCombobox } from '@/features/units-of-measurement/shared/UnitsOfMeasurementAsyncCombobox';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import { ProductImagePlaceholder } from '@/lib/components/TableCell';
import { entryMessage } from './entryCollection';
import type {
  CellValues,
  ColumnArgs,
  EditableKey,
  EditorState,
  EntryControlProps,
  ErrorChannels,
  PriceKey,
  ProductEntry,
  ProductRow,
} from './types';

export const sameTableRows = (previous: ProductRow[], next: ProductRow[]) =>
  previous === next ||
  (previous.length === next.length &&
    previous.every(
      (row, index) =>
        row.clientId === next[index].clientId &&
        row.productVariant === next[index].productVariant
    ));

// Create stable cell components once per editor. Each mounted cell subscribes to its own value.
export const createProductColumns = <
  State extends EditorState,
  Price extends PriceKey,
>({
  name,
  priceField,
  emptyLabel,
  selectEntries,
  selectErrors,
  hasOnlyBlank,
}: {
  name: 'supplyEntries' | 'surplusEntries';
  priceField: Price;
  emptyLabel: string;
  selectEntries: (
    state: State
  ) => (ProductEntry & Record<Price, number | undefined>)[];
  selectErrors: (state: State) => ErrorChannels | undefined;
  hasOnlyBlank: (
    entries: (ProductEntry & Record<Price, number | undefined>)[]
  ) => boolean;
}) => {
  type Args = ColumnArgs<State, Price>;
  type CellProps = Omit<Args, 'onDeleteEntry'> & {
    index: number;
    clientId: string;
  };
  const createEntryCell = <K extends EditableKey<Price>>(
    field: K,
    render: (props: EntryControlProps<CellValues[K]>) => ReactNode
  ) => {
    const CollectionCell = ({
      store,
      onEdit,
      index,
      clientId,
      blurredFields,
    }: CellProps) => {
      const key = `${clientId}.${field}`;
      const blurred = useSelector(blurredFields, (keys) => keys.has(key));
      const value = useSelector(store, (state) => {
        const entry: CellValues | undefined = selectEntries(state)[index];
        return entry?.[field];
      });
      const disabled = useSelector(store, (state) => state.isSubmitting);
      const errorText = useSelector(store, (state) => {
        if (!blurred && !state.submissionAttempts) return undefined;
        return entryMessage(selectErrors(state), key);
      });
      return render({
        index,
        name: `${name}[${index}].${field}`,
        value,
        disabled,
        errorText,
        onBlur: () => blurredFields.actions.mark(key),
        onValueChange: (next) =>
          onEdit({ clientId, index, field, value: next }),
      });
    };
    return memo(CollectionCell);
  };

  const RowTotal = ({
    store,
    index,
  }: Pick<Args, 'store'> & { index: number }) => {
    const total = useSelector(store, (state) => {
      const entry = selectEntries(state)[index];
      const amount = Number(entry?.quantity) * Number(entry?.[priceField]);
      return Number.isFinite(amount) ? amount : 0;
    });
    return <CurrencyValue currency="USD" value={total} />;
  };
  const RowActions = ({
    store,
    entry,
    onDeleteEntry,
  }: Pick<Args, 'store' | 'onDeleteEntry'> & { entry: ProductRow }) => {
    const disabled = useSelector(store, (state) => state.isSubmitting);
    const onlyBlank = useSelector(store, (state) =>
      hasOnlyBlank(selectEntries(state))
    );
    return (
      <Menu.Root>
        <Menu.Trigger
          disabled={disabled}
          aria-label={`Actions for ${entry.productVariant?.name || emptyLabel}`}
          appearance="iconButton"
          size="xs"
        >
          <EllipsisVertical aria-hidden="true" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner align="end">
            <Menu.Popup>
              <Menu.Item
                color="error"
                disabled={disabled || onlyBlank}
                onClick={() => onDeleteEntry(entry.clientId)}
              >
                <Trash2
                  aria-hidden="true"
                  className="size-[var(--icon-button-xs-icon)]"
                />
                Delete
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    );
  };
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

  const PriceCell = createEntryCell(priceField, ({ index, ...control }) => (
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

  return ({
    blurredFields,
    store,
    onEdit,
    onDeleteEntry,
  }: Args): DataTableColumnDef<ProductRow>[] => {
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
                  <ProductCell
                    store={store}
                    onEdit={onEdit}
                    index={row.index}
                    clientId={row.original.clientId}
                    blurredFields={blurredFields}
                  />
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
              <UnitCell
                store={store}
                onEdit={onEdit}
                index={row.index}
                clientId={row.original.clientId}
                blurredFields={blurredFields}
              />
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
            <QuantityCell
              store={store}
              onEdit={onEdit}
              index={row.index}
              clientId={row.original.clientId}
              blurredFields={blurredFields}
            />
          </DataTableCell>
        ),
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Quantity" />
        ),
        meta: { minWidth: 104 },
      },
      {
        id: priceField,
        cell: ({ row }) => (
          <DataTableCell width="full">
            <PriceCell
              store={store}
              onEdit={onEdit}
              index={row.index}
              clientId={row.original.clientId}
              blurredFields={blurredFields}
            />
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
            <CommentCell
              store={store}
              onEdit={onEdit}
              index={row.index}
              clientId={row.original.clientId}
              blurredFields={blurredFields}
            />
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
            <RowActions
              store={store}
              entry={row.original}
              onDeleteEntry={onDeleteEntry}
            />
          </DataTableCell>
        ),
        header: () => null,
        meta: { align: 'right', width: 48 },
      },
    ];
  };
};
