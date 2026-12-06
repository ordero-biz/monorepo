'use client';

import { Card, Typography } from '@ordero/ui';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleX,
  type LucideIcon,
  Pencil,
  Truck,
} from 'lucide-react';
import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { WarehouseTransferSummary } from '@/lib/domain/warehouses/types';
import { useWarehouseTransfersSummaryQuery } from '@/lib/hooks/warehouses/useWarehouseTransfersSummaryQuery';
import type { WarehouseDetailTransfersSummaryProps } from './types';

type SummaryDirection = keyof WarehouseTransferSummary;
type SummaryStatus =
  | typeof TRANSFER_STATUS.IN_TRANSIT
  | typeof TRANSFER_STATUS.REJECTED
  | typeof TRANSFER_STATUS.DRAFT;

const directionAppearance: Record<
  SummaryDirection,
  { label: string; Icon: LucideIcon }
> = {
  incoming: { label: 'Incoming', Icon: ArrowDownLeft },
  outgoing: { label: 'Outgoing', Icon: ArrowUpRight },
};

const statusAppearance: Record<
  SummaryStatus,
  {
    label: string;
    Icon: LucideIcon;
    iconClassName: string;
    inkClassName: string;
  }
> = {
  [TRANSFER_STATUS.IN_TRANSIT]: {
    label: 'In transit',
    Icon: Truck,
    iconClassName: 'bg-[var(--color-info-12)] text-[var(--info-dark)]',
    inkClassName: 'text-[var(--info-dark)]',
  },
  [TRANSFER_STATUS.REJECTED]: {
    label: 'Rejected',
    Icon: CircleX,
    iconClassName: 'bg-[var(--color-error-12)] text-[var(--error-dark)]',
    inkClassName: 'text-[var(--error-dark)]',
  },
  [TRANSFER_STATUS.DRAFT]: {
    label: 'Draft',
    Icon: Pencil,
    iconClassName: 'bg-[var(--color-warning-16)] text-[var(--warning-dark)]',
    inkClassName: 'text-[var(--warning-dark)]',
  },
};

const summaryItems: { direction: SummaryDirection; status: SummaryStatus }[] = [
  { direction: 'incoming', status: TRANSFER_STATUS.IN_TRANSIT },
  { direction: 'incoming', status: TRANSFER_STATUS.REJECTED },
  { direction: 'incoming', status: TRANSFER_STATUS.DRAFT },
  { direction: 'outgoing', status: TRANSFER_STATUS.IN_TRANSIT },
  { direction: 'outgoing', status: TRANSFER_STATUS.REJECTED },
  { direction: 'outgoing', status: TRANSFER_STATUS.DRAFT },
];

// The endpoint may omit directions, statuses or return zero counts; all are hidden.
const getVisibleItems = (summary: WarehouseTransferSummary) =>
  summaryItems.flatMap((item) => {
    const count =
      (summary[item.direction] ?? []).find(
        (entry) => entry.status === item.status
      )?.count ?? 0;

    return count > 0 ? [{ ...item, count }] : [];
  });

export const WarehouseDetailTransfersSummary = ({
  warehouseId,
}: WarehouseDetailTransfersSummaryProps) => {
  const summaryQuery = useWarehouseTransfersSummaryQuery(warehouseId);

  // The summary is supplementary: the transfers list reports load errors.
  if (!summaryQuery.data) return null;

  const visibleItems = getVisibleItems(summaryQuery.data);

  if (!visibleItems.length) return null;

  return (
    <section aria-label="Transfers summary" className="grid w-full min-w-0">
      <Card.Root variant="outlined">
        <dl className="flex flex-wrap">
          {visibleItems.map(({ direction, status, count }, index) => {
            const { label: directionLabel, Icon: DirectionIcon } =
              directionAppearance[direction];
            const {
              label: statusLabel,
              Icon: StatusIcon,
              iconClassName,
              inkClassName,
            } = statusAppearance[status];

            return (
              <div
                className={`flex min-w-[var(--space-20)] flex-[1_1_0] items-center gap-[var(--space-1-5)] px-[var(--space-2)] py-[var(--space-1-5)] ${
                  index > 0
                    ? 'border-l border-dashed border-[var(--border)]'
                    : ''
                }`}
                key={`${direction}-${status}`}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-[var(--space-5)] flex-none items-center justify-center rounded-full ${iconClassName}`}
                >
                  <StatusIcon className="size-[18px]" strokeWidth={2} />
                </span>
                <dt className="flex min-w-0 flex-1 flex-col">
                  <Typography variant="subtitle2">
                    <span className="block truncate">{directionLabel}</span>
                  </Typography>
                  <Typography color="text-secondary" variant="caption">
                    <span className="inline-flex items-center gap-[var(--space-0-5)] whitespace-nowrap">
                      <DirectionIcon
                        aria-hidden="true"
                        className={`size-[var(--space-1-5)] ${inkClassName}`}
                        strokeWidth={2.6}
                      />
                      {statusLabel}
                    </span>
                  </Typography>
                </dt>
                <dd className="flex-none">
                  <Typography variant="h5">
                    <span className="tabular-nums">{count}</span>
                  </Typography>
                </dd>
              </div>
            );
          })}
        </dl>
      </Card.Root>
    </section>
  );
};
