'use client';

import { useLocalization } from '@ordero/localization/react';
import { Alert, Chip, DataTable, Typography } from '@ordero/ui';
import { useMemo, useState } from 'react';
import type { TransferEntry } from '@/lib/domain/transfers/types';
import { RejectTransferDialog } from '../RejectTransfer';
import { TransferRouteDetails } from '../TransferRouteDetails';
import { getColumns } from './columns';
import { useReceiveTransferForm } from './hooks/useReceiveTransferForm';
import { ReceiveDiscrepancyDialog } from './ReceiveDiscrepancyDialog';
import { ReceiveTransferActions } from './ReceiveTransferActions';
import { ReceiveTransferDialog } from './ReceiveTransferDialog';
import type {
  ReceiveDiscrepancies,
  TransferInProgressDetailProps,
} from './types';
import { getReceiveDiscrepancies } from './utils/getReceiveDiscrepancies';

const getRowId = (entry: TransferEntry) => String(entry.id);

export const TransferInProgressDetail = ({
  transfer,
  onReceived,
  onRejected,
}: TransferInProgressDetailProps) => {
  const { formatNumber } = useLocalization();
  const [receiveDialogOpen, setReceiveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [discrepancies, setDiscrepancies] = useState<ReceiveDiscrepancies>({
    surpluses: [],
    losses: [],
  });
  const [discrepancyDialogOpen, setDiscrepancyDialogOpen] = useState(false);
  const { form, submit, pendingIntent } = useReceiveTransferForm({
    transfer,
    onConfirmRequired: () => setReceiveDialogOpen(true),
    onDifferencesFound: ({ entries }) => {
      setDiscrepancies(
        getReceiveDiscrepancies(transfer.transferEntries, entries)
      );
      setDiscrepancyDialogOpen(true);
    },
    // The discrepancy dialog stays open on failure so entered prices survive.
    onReceived: async (received) => {
      setDiscrepancyDialogOpen(false);
      await onReceived(received);
    },
  });

  const handleMatchAllSent = () => {
    transfer.transferEntries.forEach((entry, index) => {
      form.setFieldValue(`entries[${index}].receivedQuantity`, entry.quantity);
    });
  };

  const columns = useMemo(
    () => getColumns({ form, formatNumber }),
    [form, formatNumber]
  );
  const skuCount = transfer.transferEntries.length;

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <Alert role="note">
        <strong>In transit.</strong> Stock has been deducted from{' '}
        <strong>{transfer.sourceWarehouse.name}</strong> and is locked until
        received at <strong>{transfer.destinationWarehouse.name}</strong>. Only
        received quantities can be changed while in transit.
      </Alert>

      <div className="flex flex-col gap-[var(--space-3)]">
        <TransferRouteDetails transfer={transfer} />

        <div className="flex flex-col gap-[var(--space-2)]">
          <div className="flex items-center gap-[var(--space-1)]">
            <Typography variant="h6">Transfer entries</Typography>
            <Chip color="inherit" size="s" variant="soft">
              {formatNumber(skuCount)}
            </Chip>
          </div>
          <DataTable
            ariaLabel="Transfer entries"
            columns={columns}
            data={transfer.transferEntries}
            emptyMessage="No products in this transfer."
            getRowId={getRowId}
          />
        </div>
      </div>

      <form.Subscribe
        selector={(state) =>
          transfer.transferEntries.length === 0 ||
          transfer.transferEntries.every(
            (entry, index) =>
              state.values.entries[index]?.receivedQuantity === entry.quantity
          )
        }
      >
        {(allMatched) => (
          <ReceiveTransferActions
            matchAllDisabled={allMatched}
            onMatchAllSent={handleMatchAllSent}
            onReceive={() => submit('review')}
            onReject={() => setRejectDialogOpen(true)}
            pendingIntent={pendingIntent}
          />
        )}
      </form.Subscribe>
      <RejectTransferDialog
        onOpenChange={setRejectDialogOpen}
        onRejected={onRejected}
        open={rejectDialogOpen}
        transfer={transfer}
      />
      <ReceiveTransferDialog
        destinationWarehouseName={transfer.destinationWarehouse.name}
        disabled={pendingIntent !== null}
        onConfirm={() => submit('receive')}
        onOpenChange={setReceiveDialogOpen}
        open={receiveDialogOpen}
      />
      <ReceiveDiscrepancyDialog
        disabled={pendingIntent !== null}
        discrepancies={discrepancies}
        onConfirm={(surplusUnitCosts) => submit('receive', surplusUnitCosts)}
        onOpenChange={setDiscrepancyDialogOpen}
        open={discrepancyDialogOpen}
        transferId={transfer.id}
      />
    </div>
  );
};
