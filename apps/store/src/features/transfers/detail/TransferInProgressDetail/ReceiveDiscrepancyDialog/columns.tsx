import type { Localization } from '@ordero/localization';
import {
  Chip,
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
  NumericField,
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

type GetQuantityColumnsArgs = GetColumnsArgs & {
  productWidth: number;
};

type GetSurplusColumnsArgs = GetColumnsArgs & {
  form: ReceiveDiscrepancyForm;
};

type GetLossColumnsArgs = GetColumnsArgs & {
  lossPreviews: TransferLossPreview[] | undefined;
  loading: boolean;
};

const findLossPreview = (
  lossPreviews: TransferLossPreview[] | undefined,
  { entry }: ReceiveDiscrepancy
) => lossPreviews?.find(({ transferEntryId }) => transferEntryId === entry.id);

const getQuantityColumns = ({
  formatNumber,
  productWidth,
}: GetQuantityColumnsArgs): DataTableColumnDef<ReceiveDiscrepancy>[] => [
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
    meta: { width: productWidth, wrap: 'wrap' },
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
    meta: { align: 'right', width: 64, wrap: 'nowrap' },
  },
];

export const getSurplusColumns = ({
  form,
  formatNumber,
}: GetSurplusColumnsArgs): DataTableColumnDef<ReceiveDiscrepancy>[] => [
  ...getQuantityColumns({ formatNumber, productWidth: 192 }),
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
  lossPreviews,
  loading,
}: GetLossColumnsArgs): DataTableColumnDef<ReceiveDiscrepancy>[] => [
  ...getQuantityColumns({ formatNumber, productWidth: 216 }),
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
    meta: { align: 'right', width: 112, wrap: 'nowrap' },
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
    meta: { align: 'right', minWidth: 104, wrap: 'nowrap' },
  },
];
