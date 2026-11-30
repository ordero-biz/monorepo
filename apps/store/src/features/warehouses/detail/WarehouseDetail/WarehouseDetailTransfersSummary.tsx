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
import {
  TRANSFER_STATUS,
  TRANSFER_STATUS_LABELS,
} from '@/lib/domain/transfers/constants';
import {
  WAREHOUSE_TRANSFER_DIRECTION,
  WAREHOUSE_TRANSFER_DIRECTION_LABELS,
} from '@/lib/domain/warehouses/constants';
import type {
  WarehouseTransferDirection,
  WarehouseTransferSummary,
} from '@/lib/domain/warehouses/types';
import { useWarehouseTransfersSummaryQuery } from '@/lib/hooks/warehouses/useWarehouseTransfersSummaryQuery';
import type { WarehouseDetailTransfersSummaryProps } from './types';

type SummaryStatus =
  | typeof TRANSFER_STATUS.IN_TRANSIT
  | typeof TRANSFER_STATUS.REJECTED
  | typeof TRANSFER_STATUS.DRAFT;

const directionIcons: Record<WarehouseTransferDirection, LucideIcon> = {
  [WAREHOUSE_TRANSFER_DIRECTION.incoming]: ArrowDownLeft,
  [WAREHOUSE_TRANSFER_DIRECTION.outgoing]: ArrowUpRight,
};

const statusAppearance: Record<
  SummaryStatus,
  {
    Icon: LucideIcon;
    iconClassName: string;
    inkClassName: string;
    selectedClassName: string;
  }
> = {
  [TRANSFER_STATUS.IN_TRANSIT]: {
    Icon: Truck,
    iconClassName: 'bg-[var(--color-info-12)] text-[var(--info-dark)]',
    inkClassName: 'text-[var(--info-dark)]',
    selectedClassName:
      'bg-[var(--color-info-8)] shadow-[inset_0_-2px_0_var(--info-main)]',
  },
  [TRANSFER_STATUS.REJECTED]: {
    Icon: CircleX,
    iconClassName: 'bg-[var(--color-error-12)] text-[var(--error-dark)]',
    inkClassName: 'text-[var(--error-dark)]',
    selectedClassName:
      'bg-[var(--color-error-8)] shadow-[inset_0_-2px_0_var(--error-main)]',
  },
  [TRANSFER_STATUS.DRAFT]: {
    Icon: Pencil,
    iconClassName: 'bg-[var(--color-warning-16)] text-[var(--warning-dark)]',
    inkClassName: 'text-[var(--warning-dark)]',
    selectedClassName:
      'bg-[var(--color-warning-8)] shadow-[inset_0_-2px_0_var(--warning-main)]',
  },
};

const summaryItems: {
  direction: WarehouseTransferDirection;
  status: SummaryStatus;
}[] = [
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
  filter,
  onFilterChange,
}: WarehouseDetailTransfersSummaryProps) => {
  const summaryQuery = useWarehouseTransfersSummaryQuery(warehouseId);

  // The summary is supplementary: the transfers list reports load errors.
  if (!summaryQuery.data) return null;

  const visibleItems = getVisibleItems(summaryQuery.data);

  if (!visibleItems.length) return null;

  return (
    <section aria-label="Transfers summary" className="grid min-w-0">
      <Card.Root variant="outlined">
        <div className="flex flex-wrap">
          {visibleItems.map(({ direction, status, count }, index) => {
            const DirectionIcon = directionIcons[direction];
            const {
              Icon: StatusIcon,
              iconClassName,
              inkClassName,
              selectedClassName,
            } = statusAppearance[status];
            const isSelected =
              filter?.direction === direction && filter.status === status;

            return (
              <button
                aria-pressed={isSelected}
                className={`flex min-w-[var(--space-20)] flex-[1_1_0] cursor-pointer items-center gap-[var(--space-1-5)] px-[var(--space-2)] py-[var(--space-1-5)] text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset ${
                  isSelected
                    ? selectedClassName
                    : 'hover:bg-[var(--color-grey-8)]'
                } ${
                  index > 0
                    ? 'border-l border-dashed border-[var(--border)]'
                    : ''
                }`}
                key={`${direction}-${status}`}
                onClick={() =>
                  onFilterChange(isSelected ? undefined : { direction, status })
                }
                type="button"
              >
                <span
                  aria-hidden="true"
                  className={`flex size-[var(--space-5)] flex-none items-center justify-center rounded-full ${iconClassName}`}
                >
                  <StatusIcon className="size-[18px]" strokeWidth={2} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <Typography variant="subtitle2">
                    <span className="block truncate">
                      {WAREHOUSE_TRANSFER_DIRECTION_LABELS[direction]}
                    </span>
                  </Typography>
                  <Typography color="text-secondary" variant="caption">
                    <span className="inline-flex items-center gap-[var(--space-0-5)] whitespace-nowrap">
                      <DirectionIcon
                        aria-hidden="true"
                        className={`size-[var(--space-1-5)] ${inkClassName}`}
                        strokeWidth={2.6}
                      />
                      {TRANSFER_STATUS_LABELS[status]}
                    </span>
                  </Typography>
                </span>
                <span className="flex-none">
                  <Typography variant="h5">
                    <span className="tabular-nums">{count}</span>
                  </Typography>
                </span>
              </button>
            );
          })}
        </div>
      </Card.Root>
    </section>
  );
};
