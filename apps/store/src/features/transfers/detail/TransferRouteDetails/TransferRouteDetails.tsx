'use client';

import { useLocalization } from '@ordero/localization/react';
import { Card, Chip, cn, Typography } from '@ordero/ui';
import { ChevronRight, CircleCheck, Truck } from 'lucide-react';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import { TransferValue } from '../../shared/TransferValue';
import { TransferRouteWarehouse } from './TransferRouteWarehouse';
import './styles.css';
import type { TransferRouteDetailsProps } from './types';

const inTransitRoute = {
  ChipIcon: Truck,
  color: 'info',
  iconClassName: undefined,
  arrowClassName: 'text-[var(--info-main)]',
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
  ChipIcon: Truck,
  color: 'inherit',
  iconClassName: '-scale-x-100',
  arrowClassName: '-scale-x-100 text-grey-400',
  sourceState: 'Returned',
  sourceStateColor: 'success',
  destinationState: 'Rejected',
  destinationStateColor: 'error',
  isMoving: false,
} as const;

const routeByStatus = {
  // Drafts are edited in the form and do not show the route.
  [TRANSFER_STATUS.DRAFT]: inTransitRoute,
  [TRANSFER_STATUS.IN_TRANSIT]: inTransitRoute,
  [TRANSFER_STATUS.COMPLETED]: completedRoute,
  [TRANSFER_STATUS.REJECTED]: rejectedRoute,
  [TRANSFER_STATUS.RETURNED]: returnedRoute,
} as const;

export const TransferRouteDetails = ({
  transfer,
}: TransferRouteDetailsProps) => {
  const { formatDateTime, formatNumber } = useLocalization();
  const formatAuditEntry = (timestamp: string | null, actor: string | null) => {
    if (!timestamp) {
      return actor || null;
    }

    const date = new Date(timestamp);
    const formattedDate = Number.isNaN(date.getTime())
      ? timestamp
      : formatDateTime(date, { dateStyle: 'medium', timeStyle: 'short' });

    return [formattedDate, actor].filter(Boolean).join(' · ');
  };

  const isCompleted = transfer.status === TRANSFER_STATUS.COMPLETED;
  const isReturned = transfer.status === TRANSFER_STATUS.RETURNED;
  const isRejected = transfer.status === TRANSFER_STATUS.REJECTED || isReturned;
  const {
    ChipIcon,
    color,
    iconClassName,
    arrowClassName,
    sourceState,
    sourceStateColor,
    destinationState,
    destinationStateColor,
    isMoving,
  } = routeByStatus[transfer.status];
  const skuCount = new Set(
    transfer.transferEntries.map(({ productVariant }) => productVariant.id)
  ).size;
  const skuCountLabel = `${formatNumber(skuCount)} ${
    skuCount === 1 ? 'SKU' : 'SKUs'
  }`;
  const details = [
    { label: 'Comment', value: transfer.comment },
    {
      label: 'Created',
      value: formatAuditEntry(transfer.createdAt, transfer.createdBy),
    },
    {
      label: 'Dispatched',
      value: formatAuditEntry(transfer.dispatchedAt, transfer.dispatchedBy),
    },
    ...(isCompleted
      ? [
          {
            label: 'Received',
            value: formatAuditEntry(transfer.completedAt, transfer.completedBy),
          },
        ]
      : []),
    ...(isRejected
      ? [
          {
            label: 'Rejected',
            value: formatAuditEntry(transfer.rejectedAt, transfer.rejectedBy),
          },
          ...(isReturned
            ? [
                {
                  label: 'Returned',
                  value: formatAuditEntry(
                    transfer.completedAt,
                    transfer.completedBy
                  ),
                },
              ]
            : []),
          { label: 'Rejection reason', value: transfer.rejectionReason },
          { label: 'Rejection comment', value: transfer.rejectionComment },
        ]
      : []),
  ];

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
            state={sourceState}
            stateColor={sourceStateColor}
            warehouse={transfer.sourceWarehouse}
          />

          <div className="flex items-center justify-center gap-[var(--space-1)] py-[var(--space-0-5)] md:flex-col md:px-[var(--space-1)]">
            <div className={cn(isMoving && 'transfer-route-chip')}>
              <Chip
                color={color}
                size="s"
                startIcon={
                  <ChipIcon
                    aria-hidden="true"
                    className={cn('size-[var(--space-1-75)]', iconClassName)}
                  />
                }
                variant="soft"
              >
                {skuCountLabel}
              </Chip>
            </div>
            <div
              aria-hidden="true"
              className={cn('hidden items-center md:flex', arrowClassName)}
            >
              <span
                className={cn(
                  'transfer-route-dots h-[var(--space-0-5)] w-[var(--space-14)]',
                  isMoving && 'transfer-route-dots-moving'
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
            state={destinationState}
            stateColor={destinationStateColor}
            warehouse={transfer.destinationWarehouse}
          />
        </div>
      </Card.Content>

      <Card.Divider />

      <Card.Content>
        <dl
          className={cn(
            'grid gap-[var(--space-3)]',
            isCompleted || isReturned ? 'md:grid-cols-4' : 'md:grid-cols-3'
          )}
        >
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
  );
};
