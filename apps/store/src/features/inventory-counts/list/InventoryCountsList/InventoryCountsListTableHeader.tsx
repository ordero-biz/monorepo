'use client';

import { useRef } from 'react';
import { ListAppliedFilters } from '@/lib/components/ListAppliedFilters';
import { INVENTORY_COUNT_STATUS_LABELS } from '@/lib/domain/inventory-counts/constants';
import { InventoryCountsListFiltersDrawer } from './InventoryCountsListFiltersDrawer';
import { InventoryCountsListResultsCount } from './InventoryCountsListResultsCount';
import type { InventoryCountsListTableHeaderProps } from './types';

export const InventoryCountsListTableHeader = ({
  headingRef,
  isFiltered = false,
  isPlaceholderData = false,
  onClearFilters,
  onClearStatus,
  onClearWarehouse,
  resultsCount = 0,
  status,
  statusFilter,
  warehouseFilter,
}: InventoryCountsListTableHeaderProps) => {
  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  const isPending = status === 'pending';
  const isError = status === 'error';
  const isReady = status === 'ready';

  const appliedFilters = [
    {
      id: 'status',
      label: 'Status',
      values: statusFilter.value
        ? [
            {
              id: statusFilter.value,
              label: INVENTORY_COUNT_STATUS_LABELS[statusFilter.value],
              onRemove: onClearStatus,
            },
          ]
        : [],
    },
    {
      id: 'warehouse',
      label: 'Warehouse',
      values: warehouseFilter.value
        ? [
            {
              id: String(warehouseFilter.value.id),
              label: warehouseFilter.value.name,
              onRemove: onClearWarehouse,
            },
          ]
        : [],
    },
  ];

  return (
    <div className="flex w-full flex-col gap-[var(--space-2)]">
      <div className="flex w-full flex-wrap items-center justify-between gap-[var(--space-2)]">
        <div className="flex items-center gap-[var(--space-1)]">
          <h2
            className="rounded-[var(--radius-0-5)] text-[length:var(--subtitle1-size-desktop)] leading-[var(--subtitle1-line-height-desktop)] font-[var(--subtitle1-weight)] [font-family:var(--subtitle1-family)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            ref={headingRef}
            tabIndex={-1}
          >
            Inventory counts
          </h2>
          {isReady && (
            <InventoryCountsListResultsCount
              isFiltered={isFiltered}
              isLoading={isPlaceholderData}
              resultsCount={resultsCount}
            />
          )}
        </div>
        {!isError && (
          <InventoryCountsListFiltersDrawer
            disabled={isPending}
            onReset={onClearFilters}
            resultsCount={
              isReady && !isPlaceholderData ? resultsCount : undefined
            }
            statusFilter={statusFilter}
            triggerRef={filtersButtonRef}
            warehouseFilter={warehouseFilter}
          />
        )}
      </div>
      {!isPending && (
        <ListAppliedFilters
          filters={appliedFilters}
          focusTargetRef={isError ? headingRef : filtersButtonRef}
          onClear={onClearFilters}
        />
      )}
    </div>
  );
};
