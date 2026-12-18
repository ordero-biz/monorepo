import type { Localization } from '@ordero/localization';
import {
  Chip,
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
  NumericField,
  Skeleton,
  Typography,
} from '@ordero/ui';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import type { TransferLossPreview } from '@/lib/domain/transfers/types';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import type { ReceiveDiscrepancy } from '../types';
import { LossAmountCell } from './LossAmountCell';
import { LossUnitPriceCell } from './LossUnitPriceCell';
import type { ReceiveDiscrepancyForm } from './types';
import { validateSurplusUnitCost } from './validations';

type GetColumnsArgs = {
  formatNumber: Localization['formatNumber'];
};

type GetSurplusColumnsArgs = GetColumnsArgs & {
  form: ReceiveDiscrepancyForm;
  loading: boolean;
};

type GetLossColumnsArgs = GetColumnsArgs & {
  lossPreviews: TransferLossPreview[] | undefined;
  loading: boolean;
};

const findLossPreview = (
  lossPreviews: TransferLossPreview[] | undefined,
  { entry }: ReceiveDiscrepancy
) => lossPreviews?.find(({ transferEntryId }) => transferEntryId === entry.id);

// Both tables use the same fixed widths, so their columns line up in the dialog.
const getQuantityColumns = ({
  formatNumber,
}: GetColumnsArgs): DataTableColumnDef<ReceiveDiscrepancy>[] => [
  {
    id: 'product',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Product" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <div className="flex min-w-0 flex-col">
          <Typography variant="body2">
            {row.original.entry.productVariant.name}
          </Typography>
          <Typography color="text-secondary" variant="body2">
            {row.original.entry.productVariant.sku}
          </Typography>
        </div>
      </DataTableCell>
    ),
    meta: { width: 200, wrap: 'wrap' },
  },
  {
    id: 'sent',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Sent" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{formatNumber(row.original.entry.quantity)}</DataTableCell>
    ),
    meta: { align: 'right', width: 64, wrap: 'nowrap' },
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
    meta: { align: 'right', width: 92, wrap: 'nowrap' },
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
    meta: { align: 'right', width: 72, wrap: 'nowrap' },
  },
];

export const getSurplusColumns = ({
  form,
  formatNumber,
  loading,
}: GetSurplusColumnsArgs): DataTableColumnDef<ReceiveDiscrepancy>[] => [
  ...getQuantityColumns({ formatNumber }),
  {
    id: 'unitPrice',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Unit price" />
    ),
    cell: ({ row }) => (
      <DataTableCell width="full">
        {loading ? (
          <Skeleton />
        ) : (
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
        )}
      </DataTableCell>
    ),
    meta: { width: 128 },
  },
  {
    id: 'amount',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Amount" />
    ),
    cell: ({ row }) => (
      <DataTableCell width={loading ? 'full' : undefined}>
        {loading ? (
          <Skeleton />
        ) : (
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
        )}
      </DataTableCell>
    ),
    meta: { width: 112, wrap: 'nowrap' },
  },
];

export const getLossColumns = ({
  formatNumber,
  lossPreviews,
  loading,
}: GetLossColumnsArgs): DataTableColumnDef<ReceiveDiscrepancy>[] => [
  ...getQuantityColumns({ formatNumber }),
  {
    id: 'unitPrice',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Unit price" />
    ),
    cell: ({ row }) => (
      <LossUnitPriceCell
        loading={loading}
        lossPreview={findLossPreview(lossPreviews, row.original)}
      />
    ),
    meta: { width: 128, wrap: 'nowrap' },
  },
  {
    id: 'amount',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Amount" />
    ),
    cell: ({ row }) => (
      <LossAmountCell
        loading={loading}
        lossPreview={findLossPreview(lossPreviews, row.original)}
      />
    ),
    meta: { width: 112, wrap: 'nowrap' },
  },
];
