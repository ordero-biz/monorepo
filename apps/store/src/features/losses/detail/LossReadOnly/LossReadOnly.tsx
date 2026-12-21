'use client';

import { useLocalization } from '@ordero/localization/react';
import { Card, cn, DataTable, PageHeader, Typography } from '@ordero/ui';
import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { getTransferDetailRoute } from '@/lib/client/routes';
import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import type { LossEntry } from '@/lib/domain/losses/types';
import { formatAuditEntry } from '@/lib/utils/formatAuditEntry';
import { lossesRootBreadcrumb } from '../../shared/breadcrumbs';
import { LossStatusChip } from '../../shared/LossStatusChip';
import { getColumns } from './columns';
import type { LossReadOnlyProps } from './types';

const getRowId = (entry: LossEntry) => String(entry.id);

export const LossReadOnly = ({ loss }: LossReadOnlyProps) => {
  const { formatDateTime, formatNumber } = useLocalization();
  const columns = useMemo(
    () => getColumns({ formatNumber, status: loss.status }),
    [formatNumber, loss.status]
  );
  const information = [
    { label: 'Warehouse', value: loss.warehouse.name },
    {
      label: 'Source',
      value:
        loss.warehouseTransfer == null ? (
          'Manual'
        ) : (
          <Link
            className="group inline-flex items-center gap-[var(--space-0-5)] rounded-[var(--radius-sm)] outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            href={getTransferDetailRoute(loss.warehouseTransfer.id)}
            rel="noopener noreferrer"
            target="_blank"
          >
            {loss.warehouseTransfer.transferNumber
              ? `Transfer ${loss.warehouseTransfer.transferNumber}`
              : 'Transfer'}
            <ExternalLink
              aria-hidden="true"
              className="size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            />
            <span className="sr-only"> (opens in a new tab)</span>
          </Link>
        ),
    },
    {
      label: 'Created',
      value: formatAuditEntry({
        formatDateTime,
        timestamp: loss.createdAt,
        actor: loss.createdBy,
      }),
    },
    {
      label: 'Completed',
      value: formatAuditEntry({
        formatDateTime,
        timestamp: loss.completedAt,
        actor: loss.completedBy,
      }),
    },
    { label: 'Comment', value: loss.comment },
  ];

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <PageHeader.Root>
        <PageHeader.Left>
          <div className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
            <div className="flex min-w-0 items-center gap-[var(--space-1)]">
              <Typography variant="h5">{loss.lossNumber || 'Loss'}</Typography>
              <LossStatusChip status={loss.status} />
            </div>
            <AppBreadcrumbs
              items={[
                lossesRootBreadcrumb,
                {
                  id: 'current-loss',
                  label: loss.lossNumber || 'Loss',
                },
              ]}
            />
          </div>
        </PageHeader.Left>
      </PageHeader.Root>

      <div className="flex flex-col gap-[var(--space-3)]">
        <Card.Root variant="filled">
          <Card.Header>
            <Card.Title>Loss information</Card.Title>
          </Card.Header>
          <Card.Content>
            <div className="flex flex-col gap-[var(--space-3)]">
              <dl className="grid gap-[var(--space-3)] md:grid-cols-4">
                {information.map(({ label, value }) => (
                  <div
                    className={cn(
                      'flex min-w-0 flex-col gap-[var(--space-1)]',
                      label === 'Comment' && 'md:col-span-4'
                    )}
                    key={label}
                  >
                    <dt>
                      <Typography color="text-secondary" variant="body2">
                        {label}
                      </Typography>
                    </dt>
                    <dd className="min-w-0 whitespace-pre-wrap break-words">
                      <Typography variant="body1">{value || '-'}</Typography>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </Card.Content>
        </Card.Root>

        <div className="flex flex-col gap-[var(--space-2)]">
          <Typography variant="h6">Loss entries</Typography>
          <DataTable
            ariaLabel="Loss entries"
            columns={columns}
            data={loss.lossEntries}
            emptyMessage="No products in this loss."
            footerColumns={{
              product: <Typography variant="subtitle1">Total</Typography>,
              total: (
                <Typography variant="subtitle1">
                  {loss.status === LOSS_STATUS.COMPLETED &&
                  typeof loss.totalPrice === 'number' &&
                  Number.isFinite(loss.totalPrice) ? (
                    <CurrencyValue currency="USD" value={loss.totalPrice} />
                  ) : (
                    '-'
                  )}
                </Typography>
              ),
            }}
            getRowId={getRowId}
          />
        </div>
      </div>
    </div>
  );
};
