import { Chip, Typography } from '@ordero/ui';
import { ArrowUpRight, Warehouse } from 'lucide-react';
import Link from 'next/link';
import { getWarehouseDetailRoute } from '@/lib/client/routes';
import type { TransferRouteWarehouseProps } from './types';

export const TransferRouteWarehouse = ({
  label,
  warehouse,
  state,
  stateColor,
}: TransferRouteWarehouseProps) => (
  <div className="grid min-w-0 grid-cols-[1fr_auto] items-center gap-x-[var(--space-1)] gap-y-[var(--space-1-5)] rounded-[var(--radius-1-5)] border border-[var(--border)] bg-[var(--background-neutral)] p-[var(--space-2)]">
    <dl className="contents">
      <dt className="col-start-1 row-start-1 min-w-0">
        <Typography color="text-secondary" variant="overline">
          {label}
        </Typography>
      </dt>
      <dd className="col-span-2 row-start-2 flex min-w-0 items-center gap-[var(--space-1-5)]">
        <div className="flex size-[var(--space-5)] shrink-0 items-center justify-center rounded-[var(--radius-1-25)] border border-[var(--border)] bg-card text-[var(--text-secondary)]">
          <Warehouse aria-hidden="true" className="size-[var(--space-2-5)]" />
        </div>
        <Link
          className="group inline-flex min-w-0 max-w-full items-center gap-[var(--space-0-5)] text-[var(--text-primary)] hover:underline"
          href={getWarehouseDetailRoute(warehouse.id)}
        >
          <Typography variant="subtitle2">{warehouse.name}</Typography>
          <ArrowUpRight
            aria-hidden="true"
            className="size-[var(--space-1-75)] shrink-0 text-[var(--text-secondary)] opacity-0 transition-opacity group-hover:opacity-100"
          />
        </Link>
      </dd>
    </dl>
    <div className="col-start-2 row-start-1">
      <Chip color={stateColor} size="s" variant="soft">
        {state}
      </Chip>
    </div>
  </div>
);
