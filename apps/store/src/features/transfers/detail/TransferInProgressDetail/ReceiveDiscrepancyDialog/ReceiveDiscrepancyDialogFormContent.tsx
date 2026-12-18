import { useLocalization } from '@ordero/localization/react';
import { Button, Chip, DataTable, Dialog, Typography } from '@ordero/ui';
import { useMemo } from 'react';
import { useTransferLossPreviewQuery } from '@/lib/hooks/transfers/useTransferLossPreviewQuery';
import type { ReceiveDiscrepancy } from '../types';
import { getLossColumns, getSurplusColumns } from './columns';
import type { ReceiveDiscrepancyDialogFormContentProps } from './types';
import { getPreviewEntries } from './utils/getPreviewEntries';

const getRowId = ({ entry }: ReceiveDiscrepancy) => String(entry.id);

export const ReceiveDiscrepancyDialogFormContent = ({
  transferId,
  discrepancies: { surpluses, losses },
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
  const surplusColumns = useMemo(
    () =>
      getSurplusColumns({
        form,
        formatNumber,
        loading: isSurplusPreviewLoading,
      }),
    [form, formatNumber, isSurplusPreviewLoading]
  );
  const hasSuggestedPrice = surplusPreviews?.some(
    ({ suggestedUnitCost }) => suggestedUnitCost !== null
  );
  const lossColumns = useMemo(
    () =>
      getLossColumns({
        formatNumber,
        lossPreviews,
        loading: isLossPreviewLoading,
      }),
    [formatNumber, lossPreviews, isLossPreviewLoading]
  );
  const getCountLabel = (count: number) =>
    `${formatNumber(count)} ${count === 1 ? 'item' : 'items'}`;

  return (
    <>
      <Dialog.Content scrollable>
        <div className="flex w-0 min-w-full flex-col gap-[var(--space-3)]">
          {surpluses.length > 0 ? (
            <div
              aria-busy={isSurplusPreviewLoading}
              className="flex flex-col gap-[var(--space-1)]"
            >
              <output className="sr-only">
                {isSurplusPreviewLoading ? 'Loading suggested prices' : ''}
              </output>
              <div className="flex flex-wrap items-center gap-[var(--space-1)]">
                <Chip color="info" size="s" variant="soft">
                  {`Surplus · ${getCountLabel(surpluses.length)}`}
                </Chip>
                <Typography color="text-secondary" variant="body2">
                  {`Received more than sent · ${hasSuggestedPrice ? 'check the suggested' : 'set the'} price for the extra units`}
                </Typography>
              </div>
              <DataTable
                ariaLabel="Surplus"
                columns={surplusColumns}
                data={surpluses}
                getRowId={getRowId}
              />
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
                data={losses}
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
