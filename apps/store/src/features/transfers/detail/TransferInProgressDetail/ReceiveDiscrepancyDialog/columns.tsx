import type { Localization } from '@ordero/localization';
import {
  Chip,
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
  NumericField,
} from '@ordero/ui';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import { ProductExtendedTableCell } from '@/lib/components/TableCell';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import type { ReceiveDiscrepancy } from '../types';
import type { ReceiveDiscrepancyForm } from './types';
import { validateSurplusUnitCost } from './validations';

type GetColumnsArgs = {
  formatNumber: Localization['formatNumber'];
};

type GetSurplusColumnsArgs = GetColumnsArgs & {
  form: ReceiveDiscrepancyForm;
};

const getQuantityColumns = ({
  formatNumber,
}: GetColumnsArgs): DataTableColumnDef<ReceiveDiscrepancy>[] => [
  {
    id: 'product',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Product" />
    ),
    cell: ({ row }) => (
      <ProductExtendedTableCell
        name={row.original.entry.productVariant.name}
        sku={row.original.entry.productVariant.sku}
      />
    ),
    meta: { minWidth: 160, wrap: 'wrap' },
  },
  {
    id: 'sent',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Sent" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{formatNumber(row.original.entry.quantity)}</DataTableCell>
    ),
    meta: { align: 'right', wrap: 'nowrap' },
  },
  {
    id: 'received',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Received" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        {formatNumber(row.original.receivedQuantity)}
      </DataTableCell>
    ),
    meta: { align: 'right', wrap: 'nowrap' },
  },
  {
    id: 'difference',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Diff" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <Chip
          color={row.original.difference > 0 ? 'info' : 'warning'}
          size="s"
          variant="soft"
        >
          {formatNumber(row.original.difference, { signDisplay: 'exceptZero' })}
        </Chip>
      </DataTableCell>
    ),
    meta: { align: 'right', wrap: 'nowrap' },
  },
];

export const getSurplusColumns = ({
  form,
  formatNumber,
}: GetSurplusColumnsArgs): DataTableColumnDef<ReceiveDiscrepancy>[] => [
  ...getQuantityColumns({ formatNumber }),
  {
    id: 'unitPrice',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Unit price" />
    ),
    cell: ({ row }) => (
      <DataTableCell width="full">
        <form.Field
          name={`surpluses[${row.index}].surplusUnitCost` as const}
          validators={{
            onChange: validateSurplusUnitCost,
            onSubmit: validateSurplusUnitCost,
          }}
        >
          {(field) => (
            <form.Subscribe selector={(state) => state.submissionAttempts}>
              {(submissionAttempts) => {
                const errorText = getFieldSubmitChangeErrorText(
                  field.state.meta,
                  submissionAttempts
                );
                return (
                  <NumericField
                    aria-label={`Unit price for ${row.original.entry.productVariant.name}`}
                    errorText={errorText}
                    invalid={Boolean(errorText)}
                    name={field.name}
                    onBlur={field.handleBlur}
                    onValueChange={(value) => field.handleChange(value)}
                    required
                    size="s"
                    value={field.state.value}
                  />
                );
              }}
            </form.Subscribe>
          )}
        </form.Field>
      </DataTableCell>
    ),
    meta: { align: 'right', width: 144 },
  },
  {
    id: 'amount',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Amount" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <form.Subscribe
          selector={(state) =>
            state.values.surpluses[row.index]?.surplusUnitCost
          }
        >
          {(surplusUnitCost) => (
            <CurrencyValue
              currency="USD"
              value={(surplusUnitCost ?? 0) * row.original.difference}
            />
          )}
        </form.Subscribe>
      </DataTableCell>
    ),
    meta: { align: 'right', minWidth: 104, wrap: 'nowrap' },
  },
];

export const getLossColumns = ({
  formatNumber,
}: GetColumnsArgs): DataTableColumnDef<ReceiveDiscrepancy>[] => [
  ...getQuantityColumns({ formatNumber }),
  // Transfer entries do not include a price yet.
  {
    id: 'unitPrice',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Unit price" />
    ),
    cell: () => <DataTableCell>-</DataTableCell>,
    meta: { align: 'right', width: 144, wrap: 'nowrap' },
  },
  {
    id: 'amount',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Amount" />
    ),
    cell: () => <DataTableCell>-</DataTableCell>,
    meta: { align: 'right', minWidth: 104, wrap: 'nowrap' },
  },
];
