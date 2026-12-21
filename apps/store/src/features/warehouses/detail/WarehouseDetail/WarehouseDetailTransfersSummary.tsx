'use client';

import { Skeleton, Typography } from '@ordero/ui';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CircleX,
  type LucideIcon,
  PenLine,
  Truck,
} from 'lucide-react';
import {
  TRANSFER_STATUS,
  TRANSFER_STATUS_LABELS,
} from '@/lib/domain/transfers/constants';
import {
  WAREHOUSE_TRANSFER_DIRECTION,
  WAREHOUSE_TRANSFER_DIRECTION_LABELS,
  WAREHOUSE_TRANSFER_SUMMARY_STATUSES,
} from '@/lib/domain/warehouses/constants';
import { getWarehouseTransferMovementDirection } from '@/lib/domain/warehouses/transferDirection';
import type {
  WarehouseTransferDirection,
  WarehouseTransferSummary,
} from '@/lib/domain/warehouses/types';
import { useWarehouseTransfersSummaryQuery } from '@/lib/hooks/warehouses/useWarehouseTransfersSummaryQuery';
import type { WarehouseDetailTransfersSummaryProps } from './types';

type SummaryStatus = (typeof WAREHOUSE_TRANSFER_SUMMARY_STATUSES)[number];

const statusAppearance: Record<
  SummaryStatus,
  { Icon: LucideIcon; iconClassName: string; selectedClassName: string }
> = {
  [TRANSFER_STATUS.DRAFT]: {
    Icon: PenLine,
    iconClassName: 'bg-warning-16 text-swap-darker-lighter-warning',
    selectedClassName: 'border-warning-48',
  },
  [TRANSFER_STATUS.IN_TRANSIT]: {
    Icon: Truck,
    iconClassName: 'bg-info-12 text-swap-darker-lighter-info',
    selectedClassName: 'border-info-48',
  },
  [TRANSFER_STATUS.REJECTED]: {
    Icon: CircleX,
    iconClassName: 'bg-error-12 text-swap-darker-lighter-error',
    selectedClassName: 'border-error-48',
  },
};

const directionAppearance: Record<
  WarehouseTransferDirection,
  {
    Icon: LucideIcon;
    className: string;
    defaultClassName: string;
    selectedClassName: string;
  }
> = {
  [WAREHOUSE_TRANSFER_DIRECTION.incoming]: {
    Icon: ArrowDownLeft,
    className: 'text-swap-darker-lighter-success',
    defaultClassName:
      'border-transparent bg-success-12 enabled:hover:bg-success-24',
    selectedClassName: 'border-current bg-success-24',
  },
  [WAREHOUSE_TRANSFER_DIRECTION.outgoing]: {
    Icon: ArrowUpRight,
    className: 'text-swap-darker-lighter-info',
    defaultClassName: 'border-transparent bg-info-12 enabled:hover:bg-info-24',
    selectedClassName: 'border-current bg-info-24',
  },
};

const formatTransfersCount = (count: number) =>
  `${count} ${count === 1 ? 'transfer' : 'transfers'}`;

// The endpoint may omit directions and statuses; missing pairs count as zero.
// Buttons and their counts show where the goods move; the summary lookup key
// and filter keep the transfer's own direction.
const getSummaryItems = (summary: WarehouseTransferSummary) =>
  WAREHOUSE_TRANSFER_SUMMARY_STATUSES.map((status) => {
    const directions = Object.values(WAREHOUSE_TRANSFER_DIRECTION).map(
      (direction) => {
        const filterDirection = getWarehouseTransferMovementDirection(
          direction,
          status
        );

        return {
          direction,
          filterDirection,
          count:
            (summary[filterDirection] ?? []).find(
              (entry) => entry.status === status
            )?.count ?? 0,
        };
      }
    );

    return {
      status,
      directions,
      total: directions.reduce((sum, { count }) => sum + count, 0),
    };
  });

export const WarehouseDetailTransfersSummary = ({
  warehouseId,
  filter,
  onFilterChange,
}: WarehouseDetailTransfersSummaryProps) => {
  const summaryQuery = useWarehouseTransfersSummaryQuery(warehouseId);

  if (summaryQuery.isPending) {
    return (
      <div
        aria-hidden="true"
        className="grid min-w-0 grid-cols-1 gap-[var(--space-1-5)] lg:grid-cols-3"
      >
        {WAREHOUSE_TRANSFER_SUMMARY_STATUSES.map((status) => (
          <Skeleton
            height="calc(var(--space-5) + var(--space-1-25) * 2 + 2px)"
            key={status}
            width="100%"
          />
        ))}
      </div>
    );
  }

  if (!summaryQuery.data) return null;

  return (
    <section aria-label="Transfers summary">
      <ul className="grid min-w-0 grid-cols-1 gap-[var(--space-1-5)] lg:grid-cols-3">
        {getSummaryItems(summaryQuery.data).map(
          ({ status, directions, total }) => {
            const {
              Icon: StatusIcon,
              iconClassName,
              selectedClassName,
            } = statusAppearance[status];

            return (
              <li
                className={`flex min-w-0 items-center gap-[var(--space-1-5)] rounded-[var(--radius-1-5)] border py-[var(--space-1-25)] pr-[var(--space-1-5)] pl-[var(--space-2)] transition-colors ${
                  filter?.status === status
                    ? selectedClassName
                    : 'border-paper-outlined'
                }`}
                key={status}
              >
                <span
                  aria-hidden="true"
                  className={`flex size-[var(--space-5)] flex-none items-center justify-center rounded-full ${iconClassName}`}
                >
                  <StatusIcon
                    className="size-[var(--icon-button-xs-icon)]"
                    strokeWidth={2}
                  />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Typography variant="subtitle2">
                    <span className="block truncate">
                      {TRANSFER_STATUS_LABELS[status]}
                    </span>
                  </Typography>
                  <Typography color="text-secondary" variant="caption">
                    <span className="block truncate">
                      {formatTransfersCount(total)}
                    </span>
                  </Typography>
                </div>
                <div className="flex flex-none gap-[var(--space-0-75)]">
                  {directions.map(({ direction, filterDirection, count }) => {
                    const directionItem = directionAppearance[direction];
                    const isSelected =
                      filter?.direction === filterDirection &&
                      filter.status === status;

                    return (
                      <button
                        aria-label={`${WAREHOUSE_TRANSFER_DIRECTION_LABELS[direction]} · ${TRANSFER_STATUS_LABELS[status]}: ${count}`}
                        aria-pressed={isSelected}
                        className={`inline-flex h-[var(--space-4)] cursor-pointer items-center gap-[var(--space-0-75)] rounded-[var(--radius-1)] border pr-[var(--space-1-25)] pl-[var(--space-1)] text-[length:var(--button-medium-size-desktop)] leading-[var(--button-medium-line-height-desktop)] font-[var(--button-medium-weight)] tabular-nums transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-48 ${directionItem.className} ${
                          isSelected
                            ? directionItem.selectedClassName
                            : directionItem.defaultClassName
                        }`}
                        disabled={count === 0 && !isSelected}
                        key={direction}
                        onClick={() =>
                          onFilterChange(
                            isSelected
                              ? undefined
                              : { direction: filterDirection, status }
                          )
                        }
                        type="button"
                      >
                        <directionItem.Icon
                          aria-hidden="true"
                          className="size-[var(--space-1-75)]"
                          strokeWidth={2.4}
                        />
                        {count}
                      </button>
                    );
                  })}
                </div>
              </li>
            );
          }
        )}
      </ul>
    </section>
  );
};
