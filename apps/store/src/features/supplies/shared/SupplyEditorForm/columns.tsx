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
import { EllipsisVertical, Trash2 } from 'lucide-react';
import { ProductVariantsAsyncCombobox } from '@/features/products/shared/ProductVariantsAsyncCombobox';
import { UnitsOfMeasurementAsyncCombobox } from '@/features/units-of-measurement/shared/UnitsOfMeasurementAsyncCombobox';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import { ProductImagePlaceholder } from '@/lib/components/TableCell';
import { createEntryCell } from './CollectionCell';
import type { SupplyEntriesProps, SupplyTableRow } from './types';
import { hasOnlyBlankSupplyEntry } from './utils/entries';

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

const PriceCell = createEntryCell('unitPrice', ({ index, ...control }) => (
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
    aria-label={`Comment for row ${index + 1}`}
    size="s"
  />
));

type GetColumnsArgs = {
  collection: boolean;
  form: SupplyEntriesProps['form'];
  onDeleteEntry: (clientId: string) => Promise<void>;
};

export const getColumns = ({
  collection,
  form,
  onDeleteEntry,
}: GetColumnsArgs): DataTableColumnDef<SupplyTableRow>[] => {
  // Cell components can unmount while their rows remain in the form.
  const blurredFields = collection ? new Set<string>() : undefined;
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
                  form={form}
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
              form={form}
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
            form={form}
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
      id: 'unitPrice',
      cell: ({ row }) => (
        <DataTableCell width="full">
          <PriceCell
            form={form}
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
            <form.Subscribe
              selector={(state) => {
                const entry = state.values.supplyEntries[row.index];
                const total =
                  Number(entry?.quantity) * Number(entry?.unitPrice);
                return Number.isFinite(total) ? total : 0;
              }}
            >
              {(total) => <CurrencyValue currency="USD" value={total} />}
            </form.Subscribe>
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
            form={form}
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
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(disabled) => (
              <Menu.Root>
                <Menu.Trigger
                  disabled={disabled}
                  aria-label={`Actions for ${row.original.productVariant?.name || 'supply entry'}`}
                  appearance="iconButton"
                  size="xs"
                >
                  <EllipsisVertical aria-hidden="true" />
                </Menu.Trigger>
                <Menu.Portal>
                  <Menu.Positioner align="end">
                    <Menu.Popup>
                      <form.Subscribe
                        selector={(state) =>
                          hasOnlyBlankSupplyEntry(state.values.supplyEntries)
                        }
                      >
                        {(onlyBlank) => (
                          <Menu.Item
                            color="error"
                            disabled={disabled || onlyBlank}
                            onClick={() => onDeleteEntry(row.original.clientId)}
                          >
                            <Trash2
                              aria-hidden="true"
                              className="size-[var(--icon-button-xs-icon)]"
                            />
                            Delete
                          </Menu.Item>
                        )}
                      </form.Subscribe>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.Root>
            )}
          </form.Subscribe>
        </DataTableCell>
      ),
      header: () => null,
      meta: { align: 'right', width: 48 },
    },
  ];
};
