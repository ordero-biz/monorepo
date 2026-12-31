'use client';

import { useLocalization } from '@ordero/localization/react';
import { Alert, Chip, DataTable, Typography } from '@ordero/ui';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  CollectionErrorSummary,
  useFixedCollectionTable,
} from '@/lib/components/EditableCollection';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import { RejectTransferDialog } from '../RejectTransfer';
import { TransferRouteDetails } from '../TransferRouteDetails';
import { getColumns, SentEntriesContext } from './columns';
import { useReceiveTransferForm } from './hooks/useReceiveTransferForm';
import { ReceiveDiscrepancyDialog } from './ReceiveDiscrepancyDialog';
import { ReceiveReturnDialog } from './ReceiveReturnDialog';
import { ReceiveTransferActions } from './ReceiveTransferActions';
import { ReceiveTransferDialog } from './ReceiveTransferDialog';
import type {
  ReceiveDiscrepancies,
  TransferInProgressDetailProps,
} from './types';
import {
  editEntry,
  selectErrors,
  validateEntries,
} from './utils/entryCollection';
import { getReceiveDiscrepancies } from './utils/getReceiveDiscrepancies';

import { reconcileReceivedEntries } from './utils/reconcileReceivedEntries';

const virtualization = { threshold: 30, estimateRowHeight: () => 83 };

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
  const { form, submit, pendingIntent, blurredFields, matchAllSent } =
    useReceiveTransferForm({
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

  const rows = useMemo(
    () =>
      transfer.transferEntries.map((entry) => ({
        ...entry,
        clientId: String(entry.id),
      })),
    [transfer.transferEntries]
  );
  // Background refetches can reorder sent entries while a touched form keeps
  // its previous array. Align by ID before the new row indices become interactive.
  const previousRows = useRef(rows);
  useLayoutEffect(() => {
    const previous = previousRows.current;
    if (previous === rows) return;
    previousRows.current = rows;

    const current = form.state.values.entries;
    const { entries, reviewChanged, forgotten } = reconcileReceivedEntries(
      previous,
      rows,
      current
    );
    if (reviewChanged) {
      setReceiveDialogOpen(false);
      setDiscrepancyDialogOpen(false);
    }

    if (forgotten.length) {
      blurredFields.actions.forget(
        forgotten.map((id) => `${id}.receivedQuantity`),
        new Set(forgotten)
      );
    }
    if (
      current.length !== entries.length ||
      entries.some((entry, i) => entry !== current[i])
    ) {
      form.setFieldValue('entries', entries, { dontUpdateMeta: true });
    }
  }, [rows, form, blurredFields]);

  const { getRowId, bodyRef, rowVirtualization, errorRecovery } =
    useFixedCollectionTable({
      rows,
      virtualization,
    });
  const columns = useMemo(
    () =>
      getColumns({
        form,
        blurredFields,
        formatNumber,
        onEdit: (change) => editEntry(form, change),
      }),
    [form, blurredFields, formatNumber]
  );
  const skuCount = rows.length;

  return (
    <div data-entry-editor="" className="flex flex-col gap-[var(--space-2)]">
      <form.Field name="entries" validators={{ onChange: validateEntries }}>
        {() => null}
      </form.Field>
      {isReturn ? (
        <Alert severity="neutral">
          <strong>Returning.</strong> This transfer was rejected at{' '}
          <strong>{transfer.destinationWarehouse.name}</strong>. Products were
          not added there and remain locked until received back at{' '}
          <strong>{transfer.sourceWarehouse.name}</strong>.
        </Alert>
      ) : (
        <Alert severity="neutral">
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
          <SentEntriesContext value={rows}>
            <DataTable
              bodyRef={bodyRef}
              rowVirtualization={rowVirtualization}
              ariaLabel="Transfer entries"
              columns={columns}
              data={rows}
              emptyMessage="No products in this transfer."
              getRowId={getRowId}
            />
          </SentEntriesContext>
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
            onMatchAllSent={matchAllSent}
            errorSummary={
              <CollectionErrorSummary
                {...errorRecovery}
                blurredFields={blurredFields}
                store={form.store}
                selectErrors={selectErrors}
                disabled={pendingIntent !== null}
                itemLabel="Product"
              />
            }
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
