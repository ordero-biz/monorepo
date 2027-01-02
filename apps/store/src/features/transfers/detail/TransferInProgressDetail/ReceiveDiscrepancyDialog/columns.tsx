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
import { createContext, use } from 'react';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import {
  type CollectionBlurStore,
  createCollectionCells,
} from '@/lib/components/EditableCollection';
import type { TransferLossPreview } from '@/lib/domain/transfers/types';
import type { ReceiveDiscrepancy } from '../types';
import { LossAmountCell } from './LossAmountCell';
import { LossUnitPriceCell } from './LossUnitPriceCell';
import type { ReceiveDiscrepancyForm, SurplusRow } from './types';
import { editEntry, selectErrors } from './utils/entryCollection';
import { getSurplusAmount } from './utils/preview';

type GetColumnsArgs = {
  formatNumber: Localization['formatNumber'];
};

type GetSurplusColumnsArgs = GetColumnsArgs & {
  form: ReceiveDiscrepancyForm;
  blurredFields: CollectionBlurStore;
  loading: boolean;
};

type GetLossColumnsArgs = GetColumnsArgs & {
  lossPreviews: ReadonlyMap<number, TransferLossPreview>;
  loading: boolean;
};

export const SurplusRowsContext = createContext<readonly SurplusRow[]>([]);
const createCell = createCollectionCells({
  name: 'surpluses',
  selectEntries: (state: ReceiveDiscrepancyForm['state']) =>
    state.values.surpluses,
  selectErrors,
});

const UnitPriceCell = createCell('surplusUnitCost', ({ index, ...control }) => {
  const row = use(SurplusRowsContext)[index];
  return (
    <NumericField
      {...control}
      aria-label={`Unit price for ${row.entry.productVariant.name}`}
      invalid={Boolean(control.errorText)}
      required
      size="s"
    />
  );
});

// Both tables use the same fixed widths, so their columns line up in the dialog.
const getQuantityColumns = <Row extends ReceiveDiscrepancy>({
  formatNumber,
}: GetColumnsArgs): DataTableColumnDef<Row>[] => [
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
  blurredFields,
  formatNumber,
  loading,
}: GetSurplusColumnsArgs): DataTableColumnDef<SurplusRow>[] => {
  const onEdit = (change: Parameters<typeof editEntry>[1]) =>
    editEntry(form, change);
  return [
    ...getQuantityColumns<SurplusRow>({ formatNumber }),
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
            <UnitPriceCell
              store={form.store}
              blurredFields={blurredFields}
              onEdit={onEdit}
              index={row.index}
              clientId={row.original.clientId}
            />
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
                  value={getSurplusAmount(
                    surplusUnitCost,
                    row.original.difference
                  )}
                />
              )}
            </form.Subscribe>
          )}
        </DataTableCell>
      ),
      meta: { width: 112, wrap: 'nowrap' },
    },
  ];
};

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
        lossPreview={lossPreviews.get(row.original.entry.id)}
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
        lossPreview={lossPreviews.get(row.original.entry.id)}
      />
    ),
    meta: { width: 112, wrap: 'nowrap' },
  },
];
