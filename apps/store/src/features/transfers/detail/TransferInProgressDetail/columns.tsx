import type { Localization } from '@ordero/localization';
import {
  Copy,
  DataTableCell,
  type DataTableColumnDef,
  DataTableColumnHeader,
  IconButton,
  NumericField,
} from '@ordero/ui';
import { Check } from 'lucide-react';
import { createContext, use } from 'react';
import {
  type CollectionCellProps,
  createCollectionCells,
} from '@/lib/components/EditableCollection';
import { ProductExtendedTableCell } from '@/lib/components/TableCell';
import type { TransferEntry } from '@/lib/domain/transfers/types';
import {
  getReceivedDifference,
  TransferReceivedDifference,
} from '../TransferReceivedDifference';
import type {
  ReceiveTransferEntryFormValues,
  ReceiveTransferForm,
} from './types';
import { selectErrors } from './utils/entryCollection';

export const SentEntriesContext = createContext<readonly TransferEntry[]>([]);

const createCell = createCollectionCells({
  name: 'entries',
  selectEntries: (state: ReceiveTransferForm['state']) => state.values.entries,
  selectErrors,
});

const ReceivedQuantityCell = createCell(
  'receivedQuantity',
  ({ index, ...control }) => {
    const entry = use(SentEntriesContext)[index];
    return (
      <div className="w-0 min-w-full">
        <NumericField
          {...control}
          aria-label={`Received quantity of ${entry.productVariant.name}`}
          endAdornment={
            <IconButton
              aria-label={`Match sent quantity for ${entry.productVariant.name}`}
              disabled={control.disabled || control.value === entry.quantity}
              onClick={() => control.onValueChange(entry.quantity)}
              size="xs"
              title="Match sent quantity"
              type="button"
            >
              <Check aria-hidden="true" />
            </IconButton>
          }
          invalid={Boolean(control.errorText)}
          maxFractionDigits={3}
          required
          size="s"
        />
      </div>
    );
  }
);

type GetColumnsArgs = Omit<
  CollectionCellProps<
    ReceiveTransferForm['state'],
    ReceiveTransferEntryFormValues
  >,
  'store'
> & {
  form: ReceiveTransferForm;
  formatNumber: Localization['formatNumber'];
};

export const getColumns = ({
  form,
  blurredFields,
  onEdit,
  formatNumber,
}: GetColumnsArgs): DataTableColumnDef<
  TransferEntry & { clientId: string }
>[] => [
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
        <ReceivedQuantityCell
          store={form.store}
          blurredFields={blurredFields}
          clientId={row.original.clientId}
          index={row.index}
          onEdit={onEdit}
        />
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
          {(difference) => (
            <TransferReceivedDifference difference={difference} />
          )}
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
