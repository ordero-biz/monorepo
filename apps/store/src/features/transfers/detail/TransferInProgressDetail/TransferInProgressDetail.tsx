'use client';

import { useLocalization } from '@ordero/localization/react';
import { Alert, Chip, DataTable, Typography } from '@ordero/ui';
import { useMemo, useState } from 'react';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferEntry } from '@/lib/domain/transfers/types';
import { RejectTransferDialog } from '../RejectTransfer';
import { TransferRouteDetails } from '../TransferRouteDetails';
import { getColumns } from './columns';
import { useReceiveTransferForm } from './hooks/useReceiveTransferForm';
import { ReceiveDiscrepancyDialog } from './ReceiveDiscrepancyDialog';
import { ReceiveReturnDialog } from './ReceiveReturnDialog';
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
  onConflict,
}: TransferInProgressDetailProps) => {
  const { formatNumber } = useLocalization();
  // A rejected transfer is received back at its source warehouse.
  const isReturn = transfer.status === TRANSFER_STATUS.REJECTED;
  const [receiveDialogOpen, setReceiveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [discrepancies, setDiscrepancies] = useState<ReceiveDiscrepancies>({
    surpluses: [],
    losses: [],
  });
  const [discrepancyDialogOpen, setDiscrepancyDialogOpen] = useState(false);
  const { form, submit, pendingIntent } = useReceiveTransferForm({
    transfer,
    onConflict,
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
      {isReturn ? (
        <Alert role="note" severity="neutral">
          <strong>Rejected.</strong> The products were not added to{' '}
          <strong>{transfer.destinationWarehouse.name}</strong> and are locked
          until received back at{' '}
          <strong>{transfer.sourceWarehouse.name}</strong>. Only received
          quantities can be changed.
        </Alert>
      ) : (
        <Alert role="note" severity="neutral">
          <strong>In transit.</strong> Stock has been deducted from{' '}
          <strong>{transfer.sourceWarehouse.name}</strong> and is locked until
          received at <strong>{transfer.destinationWarehouse.name}</strong>.
        </Alert>
      )}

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
            onReject={isReturn ? undefined : () => setRejectDialogOpen(true)}
            pendingIntent={pendingIntent}
            receiveLabel={isReturn ? 'Receive return' : 'Receive'}
          />
        )}
      </form.Subscribe>
      {isReturn ? (
        <ReceiveReturnDialog
          disabled={pendingIntent !== null}
          onConfirm={() => submit('receive')}
          onOpenChange={setReceiveDialogOpen}
          open={receiveDialogOpen}
          transfer={transfer}
        />
      ) : (
        <>
          <RejectTransferDialog
            onConflict={onConflict}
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
        </>
      )}
      <ReceiveDiscrepancyDialog
        description={
          isReturn
            ? `The products will be received back at ${transfer.sourceWarehouse.name}, and a discrepancy act will be created for the items below.`
            : 'The transfer will be completed as sent, and a discrepancy act will be created for the items below.'
        }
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
