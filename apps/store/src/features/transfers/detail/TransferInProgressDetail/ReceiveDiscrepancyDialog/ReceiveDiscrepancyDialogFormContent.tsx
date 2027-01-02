import { useLocalization } from '@ordero/localization/react';
import { Button, Chip, DataTable, Dialog, Typography } from '@ordero/ui';
import { useMemo, useRef, useState } from 'react';
import {
  CollectionErrorSummary,
  createCollectionBlurStore,
  useContainedRowVirtualization,
} from '@/lib/components/EditableCollection';
import { useTransferLossPreviewQuery } from '@/lib/hooks/transfers/useTransferLossPreviewQuery';
import type { ReceiveDiscrepancy } from '../types';
import {
  getLossColumns,
  getSurplusColumns,
  SurplusRowsContext,
} from './columns';
import type { ReceiveDiscrepancyDialogFormContentProps } from './types';
import { selectErrors, validateEntries } from './utils/entryCollection';
import { getPreviewEntries } from './utils/getPreviewEntries';
import { indexPreviews } from './utils/preview';

const virtualization = { threshold: 30, estimateRowHeight: () => 77 };
const getRowId = ({ entry }: ReceiveDiscrepancy) => String(entry.id);

export const ReceiveDiscrepancyDialogFormContent = ({
  transferId,
  discrepancies: { losses },
  surplusRows,
  disabled,
  form,
  surplusPreviews,
  isSurplusPreviewLoading,
}: ReceiveDiscrepancyDialogFormContentProps) => {
  const { formatNumber } = useLocalization();
  const {
    data: lossPreviews,
    isPending,
    isFetching,
  } = useTransferLossPreviewQuery(transferId, getPreviewEntries(losses));
  const isLossPreviewLoading = isPending || (isFetching && !lossPreviews);
  const [blurredFields] = useState(createCollectionBlurStore);
  const viewportRef = useRef<HTMLDivElement>(null);
  const handledAttempt = useRef(0);
  const lossRows = useMemo(
    () => losses.map((row) => ({ ...row, clientId: getRowId(row) })),
    [losses]
  );
  const surplusTable = useContainedRowVirtualization(
    surplusRows,
    virtualization,
    viewportRef
  );
  const lossTable = useContainedRowVirtualization(
    lossRows,
    virtualization,
    viewportRef
  );
  const surplusColumns = useMemo(
    () =>
      getSurplusColumns({
        form,
        blurredFields,
        formatNumber,
        loading: isSurplusPreviewLoading,
      }),
    [form, blurredFields, formatNumber, isSurplusPreviewLoading]
  );
  const hasSuggestedPrice = surplusPreviews?.some(
    ({ suggestedUnitCost }) => suggestedUnitCost !== null
  );
  const lossColumns = useMemo(
    () =>
      getLossColumns({
        formatNumber,
        lossPreviews: indexPreviews(lossPreviews),
        loading: isLossPreviewLoading,
      }),
    [formatNumber, lossPreviews, isLossPreviewLoading]
  );
  const getCountLabel = (count: number) =>
    `${formatNumber(count)} ${count === 1 ? 'item' : 'items'}`;

  return (
    <>
      <Dialog.Content scrollable viewportRef={viewportRef}>
        <div className="flex w-0 min-w-full flex-col gap-[var(--space-3)]">
          {surplusRows.length > 0 ? (
            <div
              aria-busy={isSurplusPreviewLoading}
              className="flex flex-col gap-[var(--space-1)]"
            >
              <output className="sr-only">
                {isSurplusPreviewLoading ? 'Loading suggested prices' : ''}
              </output>
              <div className="flex flex-wrap items-center gap-[var(--space-1)]">
                <Chip color="info" size="s" variant="soft">
                  {`Surplus · ${getCountLabel(surplusRows.length)}`}
                </Chip>
                <Typography color="text-secondary" variant="body2">
                  {`Received more than sent · ${hasSuggestedPrice ? 'check the suggested' : 'set the'} price for the extra units`}
                </Typography>
              </div>
              <form.Field
                name="surpluses"
                validators={{ onChange: validateEntries }}
              >
                {() => null}
              </form.Field>
              <CollectionErrorSummary
                entries={surplusRows}
                handledAttempt={handledAttempt}
                bodyRef={surplusTable.bodyRef}
                pinRow={surplusTable.pinRow}
                scrollToRow={surplusTable.scrollToRow}
                store={form.store}
                blurredFields={blurredFields}
                selectErrors={selectErrors}
                disabled={disabled || isSurplusPreviewLoading}
                itemLabel="Price"
              />
              <SurplusRowsContext value={surplusRows}>
                <DataTable
                  ariaLabel="Surplus"
                  bodyRef={surplusTable.bodyRef}
                  rowVirtualization={surplusTable.rowVirtualization}
                  columns={surplusColumns}
                  data={surplusRows}
                  getRowId={getRowId}
                />
              </SurplusRowsContext>
            </div>
          ) : null}
          {losses.length > 0 ? (
            <div
              aria-busy={isLossPreviewLoading}
              className="flex flex-col gap-[var(--space-1)]"
            >
              <output className="sr-only">
                {isLossPreviewLoading ? 'Loading shortage prices' : ''}
              </output>
              <div className="flex flex-wrap items-center gap-[var(--space-1)]">
                <Chip color="warning" size="s" variant="soft">
                  {`Shortage · ${getCountLabel(losses.length)}`}
                </Chip>
                <Typography color="text-secondary" variant="body2">
                  Received less than sent · valued at the cost of the missing
                  units
                </Typography>
              </div>
              <DataTable
                ariaLabel="Shortage"
                columns={lossColumns}
                data={lossRows}
                bodyRef={lossTable.bodyRef}
                rowVirtualization={lossTable.rowVirtualization}
                getRowId={getRowId}
              />
            </div>
          ) : null}
        </div>
      </Dialog.Content>

      <Dialog.Footer closeButtonLabel="Cancel">
        <Button
          color="primary"
          disabled={disabled || isSurplusPreviewLoading}
          type="submit"
        >
          Receive and create act
        </Button>
      </Dialog.Footer>
    </>
  );
};
