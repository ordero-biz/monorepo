'use client';

import { useLocalization } from '@ordero/localization/react';
import { Card, cn, DataTable, PageHeader, Typography } from '@ordero/ui';
import { ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { getTransferDetailRoute } from '@/lib/client/routes';
import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import type { SurplusEntry } from '@/lib/domain/surpluses/types';
import { formatAuditEntry } from '@/lib/utils/formatAuditEntry';
import { surplusesRootBreadcrumb } from '../../shared/breadcrumbs';
import { SurplusStatusChip } from '../../shared/SurplusStatusChip';
import { getColumns } from './columns';
import type { SurplusReadOnlyProps } from './types';

const getRowId = (entry: SurplusEntry) => String(entry.id);

export const SurplusReadOnly = ({ surplus }: SurplusReadOnlyProps) => {
  const { formatDateTime, formatNumber } = useLocalization();
  const columns = useMemo(() => getColumns({ formatNumber }), [formatNumber]);
  const information = [
    { label: 'Warehouse', value: surplus.warehouse.name },
    {
      label: 'Source',
      value:
        surplus.warehouseTransfer == null ? (
          'Manual'
        ) : (
          <Link
            className="group inline-flex items-center gap-[var(--space-0-5)] rounded-[var(--radius-sm)] outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
            href={getTransferDetailRoute(surplus.warehouseTransfer.id)}
            rel="noopener noreferrer"
            target="_blank"
          >
            {surplus.warehouseTransfer.transferNumber
              ? `Transfer ${surplus.warehouseTransfer.transferNumber}`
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
        timestamp: surplus.createdAt,
        actor: surplus.createdBy,
      }),
    },
    {
      label: 'Completed',
      value: formatAuditEntry({
        formatDateTime,
        timestamp: surplus.completedAt,
        actor: surplus.completedBy,
      }),
    },
    { label: 'Comment', value: surplus.comment },
  ];

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <PageHeader.Root>
        <PageHeader.Left>
          <div className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
            <div className="flex min-w-0 items-center gap-[var(--space-1)]">
              <Typography variant="h5">
                {surplus.surplusNumber || 'Surplus'}
              </Typography>
              <SurplusStatusChip status={surplus.status} />
            </div>
            <AppBreadcrumbs
              items={[
                surplusesRootBreadcrumb,
                {
                  id: 'current-surplus',
                  label: surplus.surplusNumber || 'Surplus',
                },
              ]}
            />
          </div>
        </PageHeader.Left>
      </PageHeader.Root>

      <div className="flex flex-col gap-[var(--space-3)]">
        <Card.Root variant="filled">
          <Card.Header>
            <Card.Title>Surplus information</Card.Title>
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
          <Typography variant="h6">Surplus entries</Typography>
          <DataTable
            ariaLabel="Surplus entries"
            columns={columns}
            data={surplus.surplusEntries}
            emptyMessage="No products in this surplus."
            footerColumns={{
              product: <Typography variant="subtitle1">Total</Typography>,
              total: (
                <Typography variant="subtitle1">
                  <CurrencyValue currency="USD" value={surplus.totalPrice} />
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
