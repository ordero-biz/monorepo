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
import { useStore } from '@tanstack/react-form';
import { EllipsisVertical, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { ProductVariantsAsyncCombobox } from '@/features/products/shared/ProductVariantsAsyncCombobox';
import { UnitsOfMeasurementAsyncCombobox } from '@/features/units-of-measurement/shared/UnitsOfMeasurementAsyncCombobox';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import { ProductImagePlaceholder } from '@/lib/components/TableCell';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import type { SupplyEntriesProps, SupplyTableRow } from './types';
import { hasOnlyBlankSupplyEntry, isBlankSupplyEntry } from './utils/entries';
import {
  type SupplyEntryValidatedField,
  validateSupplyEntryField,
} from './validations';

type GetColumnsArgs = {
  form: SupplyEntriesProps['form'];
  onDeleteEntry: (clientId: string) => Promise<void>;
};

// Use scalar subscriptions so unrelated field changes do not create a fresh
// [isSubmitting, submissionAttempts] tuple for every cell.
const FieldStatus = ({
  form,
  children,
}: {
  form: SupplyEntriesProps['form'];
  children: (disabled: boolean, submissionAttempts: number) => ReactNode;
}) => {
  const disabled = useStore(form.store, (state) => state.isSubmitting);
  const attempts = useStore(form.store, (state) => state.submissionAttempts);
  return children(disabled, attempts);
};

export const getColumns = ({
  form,
  onDeleteEntry,
}: GetColumnsArgs): DataTableColumnDef<SupplyTableRow>[] => {
  // TanStack runs these onChange validators on submit as well.
  const getEntryValidator =
    (index: number, field: SupplyEntryValidatedField) => () => {
      const entry = form.getFieldValue(`supplyEntries[${index}]`);
      return entry
        ? validateSupplyEntryField({ value: entry, field })
        : undefined;
    };

  const getEntryListeners = (index: number) => ({
    onChange: async () => {
      const entry = form.getFieldValue(`supplyEntries[${index}]`);
      if (!entry || !isBlankSupplyEntry(entry)) {
        return;
      }

      // Clearing the row makes it optional, including fields with existing errors.
      const fields = [
        'productVariant',
        'unitOfMeasurement',
        'quantity',
        'unitPrice',
      ] as const;
      await Promise.all(
        fields.map((field) => {
          const name = `supplyEntries[${index}].${field}` as const;
          if (form.getFieldMeta(name)?.errors.length) {
            return form.validateField(name, 'change');
          }
          return undefined;
        })
      );
    },
  });

  return [
    {
      id: 'product',
      cell: ({ row }) => {
        const index = row.index;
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
                <form.Field
                  listeners={getEntryListeners(index)}
                  name={`supplyEntries[${index}].productVariant` as const}
                  validators={{
                    onChange: getEntryValidator(index, 'productVariant'),
                  }}
                >
                  {(field) => (
                    <FieldStatus form={form}>
                      {(disabled, submissionAttempts) => {
                        const errorText = getFieldSubmitChangeErrorText(
                          field.state.meta,
                          submissionAttempts
                        );
                        return (
                          <ProductVariantsAsyncCombobox
                            disabled={disabled}
                            aria-label={`Product for row ${index + 1}`}
                            errorText={errorText}
                            invalid={Boolean(errorText)}
                            name={field.name}
                            onBlur={field.handleBlur}
                            onValueChange={field.handleChange}
                            required
                            size="s"
                            value={field.state.value}
                          />
                        );
                      }}
                    </FieldStatus>
                  )}
                </form.Field>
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
        const index = row.index;

        return (
          <DataTableCell width="full">
            <form.Field
              listeners={getEntryListeners(index)}
              name={`supplyEntries[${index}].unitOfMeasurement` as const}
              validators={{
                onChange: getEntryValidator(index, 'unitOfMeasurement'),
              }}
            >
              {(field) => (
                <FieldStatus form={form}>
                  {(disabled, submissionAttempts) => {
                    const errorText = getFieldSubmitChangeErrorText(
                      field.state.meta,
                      submissionAttempts
                    );
                    return (
                      <UnitsOfMeasurementAsyncCombobox
                        disabled={disabled}
                        aria-label={`Unit for row ${index + 1}`}
                        errorText={errorText}
                        invalid={Boolean(errorText)}
                        name={field.name}
                        onBlur={field.handleBlur}
                        onValueChange={field.handleChange}
                        required
                        size="s"
                        value={field.state.value}
                      />
                    );
                  }}
                </FieldStatus>
              )}
            </form.Field>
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
          <form.Field
            listeners={getEntryListeners(row.index)}
            name={`supplyEntries[${row.index}].quantity` as const}
            validators={{ onChange: getEntryValidator(row.index, 'quantity') }}
          >
            {(field) => (
              <FieldStatus form={form}>
                {(disabled, submissionAttempts) => {
                  const errorText = getFieldSubmitChangeErrorText(
                    field.state.meta,
                    submissionAttempts
                  );
                  return (
                    <NumericField
                      disabled={disabled}
                      aria-label={`Quantity for row ${row.index + 1}`}
                      errorText={errorText}
                      invalid={Boolean(errorText)}
                      maxFractionDigits={3}
                      name={field.name}
                      onBlur={field.handleBlur}
                      onValueChange={field.handleChange}
                      required
                      size="s"
                      value={field.state.value}
                    />
                  );
                }}
              </FieldStatus>
            )}
          </form.Field>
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
          <form.Field
            listeners={getEntryListeners(row.index)}
            name={`supplyEntries[${row.index}].unitPrice` as const}
            validators={{ onChange: getEntryValidator(row.index, 'unitPrice') }}
          >
            {(field) => (
              <FieldStatus form={form}>
                {(disabled, submissionAttempts) => {
                  const errorText = getFieldSubmitChangeErrorText(
                    field.state.meta,
                    submissionAttempts
                  );
                  return (
                    <NumericField
                      disabled={disabled}
                      aria-label={`Unit price for row ${row.index + 1}`}
                      errorText={errorText}
                      invalid={Boolean(errorText)}
                      name={field.name}
                      onBlur={field.handleBlur}
                      onValueChange={field.handleChange}
                      required
                      size="s"
                      value={field.state.value}
                    />
                  );
                }}
              </FieldStatus>
            )}
          </form.Field>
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
          <form.Field
            listeners={getEntryListeners(row.index)}
            name={`supplyEntries[${row.index}].comment` as const}
          >
            {(field) => (
              <form.Subscribe selector={(state) => state.isSubmitting}>
                {(disabled) => (
                  <TextField
                    disabled={disabled}
                    aria-label={`Comment for row ${row.index + 1}`}
                    name={field.name}
                    onBlur={field.handleBlur}
                    onValueChange={field.handleChange}
                    size="s"
                    value={field.state.value}
                  />
                )}
              </form.Subscribe>
            )}
          </form.Field>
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
