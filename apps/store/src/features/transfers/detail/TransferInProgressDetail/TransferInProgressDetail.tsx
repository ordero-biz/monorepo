'use client';

import { useLocalization } from '@ordero/localization/react';
import { Alert, Card, Chip, DataTable, Typography } from '@ordero/ui';
import { ArrowUpRight, ChevronRight, Truck, Warehouse } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { getWarehouseDetailRoute } from '@/lib/client/routes';
import type { TransferEntry } from '@/lib/domain/transfers/types';
import { formatDateTime } from '@/lib/utils/formatDate';
import { getColumns } from './columns';
import { useReceiveTransferForm } from './hooks/useReceiveTransferForm';
import { ReceiveDiscrepancyDialog } from './ReceiveDiscrepancyDialog';
import { ReceiveTransferActions } from './ReceiveTransferActions';
import { ReceiveTransferDialog } from './ReceiveTransferDialog';
import './styles.css';
import type {
  ReceiveDiscrepancies,
  TransferInProgressDetailProps,
} from './types';
import { getReceiveDiscrepancies } from './utils/getReceiveDiscrepancies';

const getRowId = (entry: TransferEntry) => String(entry.id);

const formatAuditEntry = (timestamp: string | null, actor: string | null) => {
  if (!timestamp) {
    return actor || null;
  }

  return [formatDateTime(timestamp), actor].filter(Boolean).join(' · ');
};

export const TransferInProgressDetail = ({
  transfer,
  onReceived,
}: TransferInProgressDetailProps) => {
  const { formatNumber } = useLocalization();
  const [receiveDialogOpen, setReceiveDialogOpen] = useState(false);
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
  const dispatched = formatAuditEntry(
    transfer.dispatchedAt,
    transfer.dispatchedBy
  );
  const created = formatAuditEntry(transfer.createdAt, transfer.createdBy);
  const skuCount = transfer.transferEntries.length;
  const skuCountLabel = `${formatNumber(skuCount)} ${
    skuCount === 1 ? 'SKU' : 'SKUs'
  }`;
  const details = [
    { label: 'Comment', value: transfer.comment },
    { label: 'Dispatched', value: dispatched },
    { label: 'Created', value: created },
  ];

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <Alert role="note">
        <strong>In transit.</strong> Stock has been deducted from{' '}
        <strong>{transfer.sourceWarehouse.name}</strong> and is locked until
        received at <strong>{transfer.destinationWarehouse.name}</strong>. Only
        received quantities can be changed while in transit.
      </Alert>

      <div className="flex flex-col gap-[var(--space-3)]">
        <Card.Root variant="filled">
          <Card.Header>
            <div className="flex flex-col gap-[var(--space-0-5)]">
              <Card.Title>Transfer route &amp; details</Card.Title>
              <Card.Description>
                Movement between warehouses and dispatch log
              </Card.Description>
            </div>
          </Card.Header>

          <Card.Content>
            <div className="grid grid-cols-1 items-center gap-[var(--space-2)] md:grid-cols-[1fr_auto_1fr]">
              <div className="grid min-w-0 grid-cols-[1fr_auto] items-center gap-x-[var(--space-1)] gap-y-[var(--space-1-5)] rounded-[var(--radius-1-5)] border border-[var(--border)] bg-[var(--background-neutral)] p-[var(--space-2)]">
                <dl className="contents">
                  <dt className="col-start-1 row-start-1 min-w-0">
                    <Typography color="text-secondary" variant="overline">
                      From warehouse
                    </Typography>
                  </dt>
                  <dd className="col-span-2 row-start-2 flex min-w-0 items-center gap-[var(--space-1-5)]">
                    <div className="flex size-[var(--space-5)] shrink-0 items-center justify-center rounded-[var(--radius-1-25)] border border-[var(--border)] bg-card text-[var(--text-secondary)]">
                      <Warehouse
                        aria-hidden="true"
                        className="size-[var(--space-2-5)]"
                      />
                    </div>
                    <Link
                      className="group inline-flex min-w-0 max-w-full items-center gap-[var(--space-0-5)] text-[var(--text-primary)] hover:underline"
                      href={getWarehouseDetailRoute(
                        transfer.sourceWarehouse.id
                      )}
                    >
                      <Typography variant="subtitle2">
                        {transfer.sourceWarehouse.name}
                      </Typography>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-[var(--space-1-75)] shrink-0 text-[var(--text-secondary)] opacity-0 transition-opacity group-hover:opacity-100"
                      />
                    </Link>
                  </dd>
                </dl>
                <div className="col-start-2 row-start-1">
                  <Chip color="inherit" size="s" variant="soft">
                    Dispatched
                  </Chip>
                </div>
              </div>

              <div className="flex items-center justify-center gap-[var(--space-1)] py-[var(--space-0-5)] md:flex-col md:px-[var(--space-1)]">
                <div className="transfer-route-chip">
                  <Chip
                    color="info"
                    size="s"
                    startIcon={
                      <Truck
                        aria-hidden="true"
                        className="size-[var(--space-1-75)]"
                      />
                    }
                    variant="soft"
                  >
                    {skuCountLabel}
                  </Chip>
                </div>
                <div
                  aria-hidden="true"
                  className="hidden items-center text-[var(--info-main)] md:flex"
                >
                  <span className="transfer-route-dots h-[var(--space-0-5)] w-[var(--space-14)]" />
                  <ChevronRight
                    className="-ml-[var(--space-1)] size-[var(--space-2)]"
                    strokeWidth={3}
                  />
                </div>
              </div>

              <div className="grid min-w-0 grid-cols-[1fr_auto] items-center gap-x-[var(--space-1)] gap-y-[var(--space-1-5)] rounded-[var(--radius-1-5)] border border-[var(--border)] bg-[var(--background-neutral)] p-[var(--space-2)]">
                <dl className="contents">
                  <dt className="col-start-1 row-start-1 min-w-0">
                    <Typography color="text-secondary" variant="overline">
                      To warehouse
                    </Typography>
                  </dt>
                  <dd className="col-span-2 row-start-2 flex min-w-0 items-center gap-[var(--space-1-5)]">
                    <div className="flex size-[var(--space-5)] shrink-0 items-center justify-center rounded-[var(--radius-1-25)] border border-[var(--border)] bg-card text-[var(--text-secondary)]">
                      <Warehouse
                        aria-hidden="true"
                        className="size-[var(--space-2-5)]"
                      />
                    </div>
                    <Link
                      className="group inline-flex min-w-0 max-w-full items-center gap-[var(--space-0-5)] text-[var(--text-primary)] hover:underline"
                      href={getWarehouseDetailRoute(
                        transfer.destinationWarehouse.id
                      )}
                    >
                      <Typography variant="subtitle2">
                        {transfer.destinationWarehouse.name}
                      </Typography>
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-[var(--space-1-75)] shrink-0 text-[var(--text-secondary)] opacity-0 transition-opacity group-hover:opacity-100"
                      />
                    </Link>
                  </dd>
                </dl>
                <div className="col-start-2 row-start-1">
                  <Chip color="info" size="s" variant="soft">
                    Awaiting receipt
                  </Chip>
                </div>
              </div>
            </div>
          </Card.Content>

          <Card.Divider />

          <Card.Content>
            <dl className="grid gap-[var(--space-3)] md:grid-cols-3">
              {details.map(({ label, value }) => (
                <div
                  className="flex min-w-0 flex-col gap-[var(--space-0-5)]"
                  key={label}
                >
                  <dt>
                    <Typography color="text-secondary" variant="body2">
                      {label}
                    </Typography>
                  </dt>
                  <dd className="min-w-0 whitespace-pre-wrap break-words">
                    <Typography variant="body2">{value || '-'}</Typography>
                  </dd>
                </div>
              ))}
            </dl>
          </Card.Content>
        </Card.Root>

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
            pendingIntent={pendingIntent}
          />
        )}
      </form.Subscribe>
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
      />
    </div>
  );
};
