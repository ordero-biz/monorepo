'use client';

import { useLocalization } from '@ordero/localization/react';
import { Card, Chip, cn, Typography } from '@ordero/ui';
import { ChevronRight, CircleCheck, CircleX, Truck } from 'lucide-react';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferStatus } from '@/lib/domain/transfers/types';
import { formatAuditEntry } from '@/lib/utils/formatAuditEntry';
import { TransferValue } from '../../shared/TransferValue';
import { TransferRouteWarehouse } from './TransferRouteWarehouse';
import './styles.css';
import type { TransferRouteDetailsProps } from './types';

const inTransitRoute = {
  ChipIcon: Truck,
  color: 'info',
  iconClassName: undefined,
  arrowClassName: 'text-swap-main-light-info',
  sourceState: 'Dispatched',
  sourceStateColor: 'inherit',
  destinationState: 'Awaiting receipt',
  destinationStateColor: 'info',
  isMoving: true,
} as const;

const completedRoute = {
  ChipIcon: CircleCheck,
  color: 'success',
  iconClassName: undefined,
  arrowClassName: 'text-swap-dark-light-success',
  sourceState: 'Dispatched',
  sourceStateColor: 'inherit',
  destinationState: 'Received',
  destinationStateColor: 'success',
  isMoving: false,
} as const;

// Rejected products travel back, so the route points to the source warehouse.
const rejectedRoute = {
  ChipIcon: Truck,
  color: 'error',
  iconClassName: '-scale-x-100',
  arrowClassName: '-scale-x-100 text-swap-dark-light-error opacity-48',
  sourceState: 'Awaiting return',
  sourceStateColor: 'info',
  destinationState: 'Rejected',
  destinationStateColor: 'error',
  isMoving: true,
} as const;

const returnedRoute = {
  ChipIcon: CircleX,
  color: 'error',
  iconClassName: undefined,
  arrowClassName: '-scale-x-100 text-swap-dark-light-error opacity-48',
  sourceState: 'Returned',
  sourceStateColor: 'success',
  destinationState: 'Rejected',
  destinationStateColor: 'error',
  isMoving: false,
} as const;

const getRouteConfig = (status: TransferStatus) => {
  switch (status) {
    case TRANSFER_STATUS.COMPLETED:
      return completedRoute;
    case TRANSFER_STATUS.REJECTED:
      return rejectedRoute;
    case TRANSFER_STATUS.RETURNED:
      return returnedRoute;
    default:
      return inTransitRoute;
  }
};

export const TransferRouteDetails = ({
  transfer,
}: TransferRouteDetailsProps) => {
  const { formatDateTime, formatNumber } = useLocalization();

  const isCompleted = transfer.status === TRANSFER_STATUS.COMPLETED;
  const isReturned = transfer.status === TRANSFER_STATUS.RETURNED;
  const isRejected = transfer.status === TRANSFER_STATUS.REJECTED || isReturned;
  const route = getRouteConfig(transfer.status);
  const skuCount = new Set(
    transfer.transferEntries.map(({ productVariant }) => productVariant.id)
  ).size;
  const skuCountLabel = `${formatNumber(skuCount)} ${
    skuCount === 1 ? 'SKU' : 'SKUs'
  }`;
  const auditEntries = [
    {
      label: 'Created',
      value: formatAuditEntry({
        formatDateTime,
        timestamp: transfer.createdAt,
        actor: transfer.createdBy,
      }),
    },
    {
      label: 'Dispatched',
      value: formatAuditEntry({
        formatDateTime,
        timestamp: transfer.dispatchedAt,
        actor: transfer.dispatchedBy,
      }),
    },
    ...(isCompleted
      ? [
          {
            label: 'Received',
            value: formatAuditEntry({
              formatDateTime,
              timestamp: transfer.completedAt,
              actor: transfer.completedBy,
            }),
          },
        ]
      : []),
    ...(isRejected
      ? [
          {
            label: 'Rejected',
            value: formatAuditEntry({
              formatDateTime,
              timestamp: transfer.rejectedAt,
              actor: transfer.rejectedBy,
            }),
          },
          ...(isReturned
            ? [
                {
                  label: 'Returned',
                  value: formatAuditEntry({
                    formatDateTime,
                    timestamp: transfer.completedAt,
                    actor: transfer.completedBy,
                  }),
                },
              ]
            : []),
        ]
      : []),
  ];
  const auditGridColsClass =
    auditEntries.length === 4
      ? 'md:grid-cols-4'
      : auditEntries.length === 3
        ? 'md:grid-cols-3'
        : 'md:grid-cols-2';

  return (
    <Card.Root variant="filled">
      <Card.Header>
        <div className="flex flex-col gap-[var(--space-0-5)]">
          <Card.Title>Transfer route &amp; details</Card.Title>
          <Card.Description>
            Movement between warehouses and dispatch log
          </Card.Description>
        </div>
        <TransferValue label="Transfer value" value={transfer.totalPrice} />
      </Card.Header>

      <Card.Content>
        <div className="grid grid-cols-1 items-center gap-[var(--space-2)] md:grid-cols-[1fr_auto_1fr]">
          <TransferRouteWarehouse
            label="From warehouse"
            state={route.sourceState}
            stateColor={route.sourceStateColor}
            warehouse={transfer.sourceWarehouse}
          />

          <div className="flex items-center justify-center gap-[var(--space-1)] py-[var(--space-0-5)] md:flex-col md:px-[var(--space-1)]">
            <div className={cn(route.isMoving && 'transfer-route-chip')}>
              <Chip
                color={route.color}
                size="s"
                startIcon={
                  <route.ChipIcon
                    aria-hidden="true"
                    className={cn(
                      'size-[var(--space-1-75)]',
                      route.iconClassName
                    )}
                  />
                }
                variant="soft"
              >
                {skuCountLabel}
              </Chip>
            </div>
            <div
              aria-hidden="true"
              className={cn(
                'hidden items-center md:flex',
                route.arrowClassName
              )}
            >
              <span
                className={cn(
                  'transfer-route-dots h-[var(--space-0-5)] w-[var(--space-14)]',
                  route.isMoving && 'transfer-route-dots-moving'
                )}
              />
              <ChevronRight
                className="-ml-[var(--space-1)] size-[var(--space-2)]"
                strokeWidth={3}
              />
            </div>
          </div>

          <TransferRouteWarehouse
            label="To warehouse"
            state={route.destinationState}
            stateColor={route.destinationStateColor}
            warehouse={transfer.destinationWarehouse}
          />
        </div>
      </Card.Content>

      <Card.Divider />

      <Card.Content>
        <div className="flex flex-col gap-[var(--space-2-5)]">
          <dl className={cn('grid gap-[var(--space-3)]', auditGridColsClass)}>
            {auditEntries.map(({ label, value }) => (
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

          <dl className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
            <dt>
              <Typography color="text-secondary" variant="body2">
                Comment
              </Typography>
            </dt>
            <dd className="max-w-prose min-w-0 whitespace-pre-wrap break-words">
              <Typography variant="body2">{transfer.comment || '-'}</Typography>
            </dd>
          </dl>

          {isRejected && (
            <dl
              className={cn(
                'grid gap-[var(--space-3)] border-t border-[var(--border)] pt-[var(--space-2)]',
                auditGridColsClass
              )}
            >
              <div className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
                <dt>
                  <Typography color="text-secondary" variant="body2">
                    Rejection reason
                  </Typography>
                </dt>
                <dd className="min-w-0 break-words">
                  <Typography variant="body2">
                    {transfer.rejectionReason || '-'}
                  </Typography>
                </dd>
              </div>
              <div
                className={cn(
                  'flex min-w-0 flex-col gap-[var(--space-0-5)]',
                  auditEntries.length === 4 ? 'md:col-span-3' : 'md:col-span-2'
                )}
              >
                <dt>
                  <Typography color="text-secondary" variant="body2">
                    Rejection comment
                  </Typography>
                </dt>
                <dd className="max-w-prose min-w-0 whitespace-pre-wrap break-words">
                  <Typography variant="body2">
                    {transfer.rejectionComment || '-'}
                  </Typography>
                </dd>
              </div>
            </dl>
          )}
        </div>
      </Card.Content>
    </Card.Root>
  );
};
