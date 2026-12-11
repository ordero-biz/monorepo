import type { Localization } from '@ordero/localization';
import {
  Chip,
  Copy,
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
  IconButton,
  NumericField,
  Typography,
} from '@ordero/ui';
import { Check } from 'lucide-react';
import { ProductExtendedTableCell } from '@/lib/components/TableCell';
import type { TransferEntry } from '@/lib/domain/transfers/types';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import type { ReceiveTransferForm } from './types';
import { getReceivedDifference } from './utils/receivedDifference';
import { validateReceivedQuantity } from './validations';

type GetColumnsArgs = {
  form: ReceiveTransferForm;
  formatNumber: Localization['formatNumber'];
};

export const getColumns = ({
  form,
  formatNumber,
}: GetColumnsArgs): DataTableColumnDef<TransferEntry>[] => [
  {
    id: 'product',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Product" />
    ),
    cell: ({ row }) => (
      <ProductExtendedTableCell
        name={row.original.productVariant.name}
        sku={row.original.productVariant.sku}
      />
    ),
  },
  {
    id: 'barcode',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Barcode" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <Copy.Root>
          <span>{row.original.productVariant.barcode}</span>
          <Copy.Button
            copyLabel="Copy barcode"
            onClick={(event) => event.stopPropagation()}
            size="xs"
            value={row.original.productVariant.barcode}
          />
        </Copy.Root>
      </DataTableCell>
    ),
  },
  {
    id: 'unit',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Unit" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        {row.original.unitOfMeasurement.name}
        {row.original.unitOfMeasurement.symbol
          ? ` (${row.original.unitOfMeasurement.symbol})`
          : ''}
      </DataTableCell>
    ),
  },
  {
    id: 'sent',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Sent" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{formatNumber(row.original.quantity)}</DataTableCell>
    ),
    meta: { align: 'right', wrap: 'nowrap' },
  },
  {
    id: 'received',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Received" />
    ),
    cell: ({ row }) => (
      <DataTableCell width="full">
        <form.Field
          name={`entries[${row.index}].receivedQuantity` as const}
          validators={{
            onChange: validateReceivedQuantity,
            onSubmit: validateReceivedQuantity,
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
                  <div className="w-0 min-w-full">
                    <NumericField
                      aria-label={`Received quantity of ${row.original.productVariant.name}`}
                      endAdornment={
                        <IconButton
                          aria-label={`Match sent quantity for ${row.original.productVariant.name}`}
                          disabled={field.state.value === row.original.quantity}
                          onClick={() =>
                            field.handleChange(row.original.quantity)
                          }
                          size="xs"
                          title="Match sent quantity"
                          type="button"
                        >
                          <Check aria-hidden="true" />
                        </IconButton>
                      }
                      errorText={errorText}
                      invalid={Boolean(errorText)}
                      maxFractionDigits={3}
                      name={field.name}
                      onBlur={field.handleBlur}
                      onValueChange={(value) => field.handleChange(value)}
                      required
                      size="s"
                      value={field.state.value}
                    />
                  </div>
                );
              }}
            </form.Subscribe>
          )}
        </form.Field>
      </DataTableCell>
    ),
    meta: { width: 160, wrap: 'nowrap' },
  },
  {
    id: 'difference',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Difference" />
    ),
    cell: ({ row }) => (
      <DataTableCell>
        <form.Subscribe
          selector={(state) =>
            getReceivedDifference(
              row.original.quantity,
              state.values.entries[row.index]?.receivedQuantity
            )
          }
        >
          {(difference) =>
            difference ? (
              <Chip
                color={difference > 0 ? 'info' : 'warning'}
                size="s"
                variant="soft"
              >
                {formatNumber(difference, { signDisplay: 'exceptZero' })}
              </Chip>
            ) : (
              <Typography color="text-disabled" variant="body2">
                {difference === 0 ? formatNumber(0) : '-'}
              </Typography>
            )
          }
        </form.Subscribe>
      </DataTableCell>
    ),
    meta: { align: 'right', wrap: 'nowrap' },
  },
  {
    id: 'comment',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Comment" />
    ),
    cell: ({ row }) => (
      <DataTableCell>{row.original.comment || null}</DataTableCell>
    ),
  },
];
