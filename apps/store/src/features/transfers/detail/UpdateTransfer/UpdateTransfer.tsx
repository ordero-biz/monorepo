'use client';

import { useLocalization } from '@ordero/localization/react';
import { Alert, Card, Typography } from '@ordero/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  FormConflictResolver,
  useFormRefreshAdapter,
} from '@/lib/components/FormConflictResolver';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferDetails } from '@/lib/domain/transfers/types';
import { useRestoreFocus } from '@/lib/hooks/accessibility/useRestoreFocus';
import { transfersQueryKeys } from '@/lib/query/transfers/transfersQueryKeys';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import { formatAuditEntry } from '@/lib/utils/formatAuditEntry';
import {
  getTransferFormDefaults,
  SourceWarehouseChangeDialog,
  TransferEditorForm,
  useSourceWarehouseChange,
} from '../../shared/TransferEditorForm';
import { TransferCompletedDetail } from '../TransferCompletedDetail';
import { TransferInProgressDetail } from '../TransferInProgressDetail';
import { transferConflictPolicy } from './conflictPolicy';
import { useUpdateTransferForm } from './hooks/useUpdateTransferForm';
import { TransferDetailHeader } from './TransferDetailHeader';
import type { UpdateTransferProps } from './types';

export const UpdateTransfer = ({
  transfer,
  referenceTime,
  onDeleted,
}: UpdateTransferProps) => {
  const queryClient = useQueryClient();
  const { formatDateTime } = useLocalization();
  // The PATCH baseline and expected version must advance together, only after
  // a successful save or an accepted refresh of the editor.
  const [baseline, setBaseline] = useState(transfer);
  const syncSavedTransfer = async (updatedTransfer: TransferDetails) => {
    queryClient.setQueryData<TransferDetails>(
      transfersQueryKeys.detail(updatedTransfer.id),
      (cachedTransfer) =>
        cachedTransfer && cachedTransfer.version > updatedTransfer.version
          ? cachedTransfer
          : updatedTransfer
    );

    const warehouseIds =
      updatedTransfer.status === TRANSFER_STATUS.DRAFT
        ? []
        : [
            updatedTransfer.sourceWarehouse.id,
            updatedTransfer.destinationWarehouse.id,
          ];

    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: transfersQueryKeys.list,
      }),
      ...warehouseIds.flatMap((warehouseId) => [
        queryClient.invalidateQueries({
          queryKey: warehousesQueryKeys.stock(warehouseId),
        }),
        queryClient.invalidateQueries({
          queryKey: warehousesQueryKeys.detail(warehouseId),
        }),
      ]),
    ]);
  };
  const refreshTransferDetail = () =>
    queryClient.invalidateQueries({
      queryKey: transfersQueryKeys.detail(transfer.id),
      exact: true,
    });
  const handleTransferFinished = async (finishedTransfer: TransferDetails) => {
    await syncSavedTransfer(finishedTransfer);
    setBaseline(finishedTransfer);
  };
  const { form, submit, pendingIntent, blurredFields, reset } =
    useUpdateTransferForm({
      transfer: baseline,
      onUpdated: async (updatedTransfer) => {
        await syncSavedTransfer(updatedTransfer);
        reset(getTransferFormDefaults(updatedTransfer));
        setBaseline(updatedTransfer);
      },
      onVersionConflict: refreshTransferDetail,
    });
  const refreshForm = useFormRefreshAdapter({ form, pendingIntent, reset });
  const sourceChange = useSourceWarehouseChange(form, blurredFields);
  const sourceWarehouseRef = useRestoreFocus<HTMLInputElement>(
    sourceChange.pendingChange !== null
  );

  // Draft refreshes go through conflict resolution. Other views can follow
  // the query as long as it is at least as recent as the local baseline.
  const detailTransfer =
    baseline.status !== TRANSFER_STATUS.DRAFT &&
    transfer.version >= baseline.version
      ? transfer
      : baseline;

  // Later stock changes keep the version, so take the estimate from the query
  // until another version is waiting for review.
  const { totalPrice: estimatedValue } =
    transfer.version === baseline.version ? transfer : baseline;

  if (
    detailTransfer.status === TRANSFER_STATUS.IN_TRANSIT ||
    detailTransfer.status === TRANSFER_STATUS.REJECTED
  ) {
    return (
      <div className="flex flex-col gap-[var(--space-2)]">
        <TransferDetailHeader
          referenceTime={referenceTime}
          transfer={detailTransfer}
        />
        <TransferInProgressDetail
          // Counts for the destination must not carry over to the return.
          key={detailTransfer.status}
          onConflict={refreshTransferDetail}
          onReceived={handleTransferFinished}
          onRejected={handleTransferFinished}
          transfer={detailTransfer}
        />
      </div>
    );
  }

  if (
    detailTransfer.status === TRANSFER_STATUS.COMPLETED ||
    detailTransfer.status === TRANSFER_STATUS.RETURNED
  ) {
    return (
      <div className="flex flex-col gap-[var(--space-2)]">
        <TransferDetailHeader
          referenceTime={referenceTime}
          transfer={detailTransfer}
        />
        <TransferCompletedDetail transfer={detailTransfer} />
      </div>
    );
  }

  if (detailTransfer.status !== TRANSFER_STATUS.DRAFT) {
    return (
      <div className="flex flex-col gap-[var(--space-2)]">
        <TransferDetailHeader
          referenceTime={referenceTime}
          transfer={detailTransfer}
        />
        <Card.Root variant="filled">
          <Card.Content>
            <Typography color="text-secondary" variant="body2">
              Details for this transfer status are not available yet.
            </Typography>
          </Card.Content>
        </Card.Root>
      </div>
    );
  }

  return (
    <FormConflictResolver.Provider
      baseline={baseline}
      form={refreshForm}
      latest={transfer}
      onBaselineChange={setBaseline}
      policy={transferConflictPolicy}
    >
      <div className="flex flex-col gap-[var(--space-2)]">
        <TransferDetailHeader
          onDeleted={onDeleted}
          referenceTime={referenceTime}
          transfer={baseline}
        />
        {transfer.status === TRANSFER_STATUS.DRAFT && (
          <Alert severity="neutral">
            <strong>Draft.</strong> Nothing has left the warehouse yet. You can
            change everything until you press Transfer.
          </Alert>
        )}
        <TransferEditorForm
          blurredFields={blurredFields}
          created={formatAuditEntry({
            formatDateTime,
            timestamp: baseline.createdAt,
            actor: baseline.createdBy,
          })}
          estimatedValue={estimatedValue ?? null}
          form={form}
          onSourceWarehouseChange={sourceChange.requestChange}
          pendingIntent={pendingIntent}
          sourceWarehouseRef={sourceWarehouseRef}
          submit={submit}
          updated={formatAuditEntry({
            formatDateTime,
            timestamp: baseline.updatedAt,
            actor: baseline.updatedBy,
          })}
        >
          <SourceWarehouseChangeDialog
            onCancel={sourceChange.cancelChange}
            onConfirm={sourceChange.confirmChange}
            pendingChange={sourceChange.pendingChange}
          />
        </TransferEditorForm>
      </div>
    </FormConflictResolver.Provider>
  );
};
