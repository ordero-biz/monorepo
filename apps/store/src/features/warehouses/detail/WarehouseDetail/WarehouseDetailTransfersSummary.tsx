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
import { WAREHOUSE_TRANSFER_SUMMARY_STATUSES } from '@/lib/domain/warehouses/constants';
import type { WarehouseTransferSummary } from '@/lib/domain/warehouses/types';
import { useWarehouseTransfersSummaryQuery } from '@/lib/hooks/warehouses/useWarehouseTransfersSummaryQuery';
import type { WarehouseDetailTransfersSummaryProps } from './types';

const summaryDirections = [
  'incoming',
  'outgoing',
] as const satisfies readonly (keyof WarehouseTransferSummary)[];

type SummaryDirection = (typeof summaryDirections)[number];
type SummaryStatus = (typeof WAREHOUSE_TRANSFER_SUMMARY_STATUSES)[number];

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
    iconClassName: 'bg-[var(--color-info-12)] text-swap-dark-light-info',
    inkClassName: 'text-swap-dark-light-info',
  },
  [TRANSFER_STATUS.REJECTED]: {
    label: 'Rejected',
    Icon: CircleX,
    iconClassName: 'bg-[var(--color-error-12)] text-swap-dark-light-error',
    inkClassName: 'text-swap-dark-light-error',
  },
  [TRANSFER_STATUS.DRAFT]: {
    label: 'Draft',
    Icon: Pencil,
    iconClassName:
      'bg-[var(--color-warning-16)] text-swap-darker-lighter-warning',
    inkClassName: 'text-swap-darker-lighter-warning',
  },
};

const summaryItems = summaryDirections.flatMap((direction) =>
  WAREHOUSE_TRANSFER_SUMMARY_STATUSES.map((status) => ({
    direction,
    status,
  }))
);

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
        <dl className="-mt-px -ml-px flex flex-wrap">
          {visibleItems.map(({ direction, status, count }) => {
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
                className="flex min-w-[var(--space-20)] flex-[1_1_0] items-center gap-[var(--space-1-5)] border-t border-l border-dashed border-[var(--border)] px-[var(--space-2)] py-[var(--space-1-5)]"
                key={`${direction}-${status}`}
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
                <dt className="flex min-w-0 flex-1 flex-col">
                  <Typography variant="subtitle2">
                    <span className="block truncate">{directionLabel}</span>
                  </Typography>{' '}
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
                  <span className="text-[length:var(--h5-size-mobile)] leading-[var(--h5-line-height-mobile)] font-[var(--h5-weight)] text-[var(--text-primary)] tabular-nums [font-family:var(--h5-family)] tracking-[var(--h5-letter-spacing)] md:text-[length:var(--h5-size-desktop)] md:leading-[var(--h5-line-height-desktop)]">
                    {count}
                  </span>
                </dd>
              </div>
            );
          })}
        </dl>
      </Card.Root>
    </section>
  );
};
