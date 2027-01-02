'use client';

import { X } from 'lucide-react';
import { useRef } from 'react';
import { WarehousesAsyncCombobox } from '@/features/warehouses';
import {
  ListFiltersDrawer,
  ListFiltersSection,
} from '@/lib/components/ListFiltersDrawer';
import {
  INVENTORY_COUNT_STATUS,
  INVENTORY_COUNT_STATUS_LABELS,
} from '@/lib/domain/inventory-counts/constants';
import { IconButton, Select } from '@/ui/index';
import type { InventoryCountsListFiltersDrawerProps } from './types';

const ALL_STATUSES = 'ALL';

const inventoryCountStatuses = [
  INVENTORY_COUNT_STATUS.DRAFT,
  INVENTORY_COUNT_STATUS.IN_PROGRESS,
  INVENTORY_COUNT_STATUS.COMPLETED,
] as const;

const statusOptions = [
  { label: 'All statuses', value: ALL_STATUSES },
  ...inventoryCountStatuses.map((status) => ({
    label: INVENTORY_COUNT_STATUS_LABELS[status],
    value: status,
  })),
];

export const InventoryCountsListFiltersDrawer = ({
  disabled,
  onReset,
  resultsCount,
  statusFilter,
  triggerRef,
  warehouseFilter,
}: InventoryCountsListFiltersDrawerProps) => {
  const warehouseInputRef = useRef<HTMLInputElement>(null);

  const activeCount = [statusFilter.value, warehouseFilter.value].filter(
    Boolean
  ).length;

  const handleStatusChange = (value: string | null) =>
    statusFilter.onValueChange(
      inventoryCountStatuses.find((status) => status === value)
    );

  return (
    <ListFiltersDrawer
      activeCount={activeCount}
      disabled={disabled}
      onReset={onReset}
      resultsCount={resultsCount}
      triggerRef={triggerRef}
    >
      <ListFiltersSection title="Status">
        <Select
          aria-label="Status"
          onValueChange={handleStatusChange}
          options={statusOptions}
          size="s"
          value={statusFilter.value ?? ALL_STATUSES}
          width="full"
        />
      </ListFiltersSection>
      <ListFiltersSection title="Warehouse">
        <WarehousesAsyncCombobox
          aria-label="Warehouse"
          endAdornment={
            warehouseFilter.value && (
              <IconButton
                aria-label="Clear warehouse"
                color="inherit"
                onClick={(event) => {
                  event.stopPropagation();
                  warehouseFilter.onValueChange(null);
                  warehouseInputRef.current?.focus();
                }}
                onPointerDown={(event) => event.stopPropagation()}
                size="xs"
                type="button"
                variant="text"
              >
                <X aria-hidden="true" />
              </IconButton>
            )
          }
          onValueChange={warehouseFilter.onValueChange}
          placeholder="All warehouses"
          ref={warehouseInputRef}
          size="s"
          value={warehouseFilter.value}
        />
      </ListFiltersSection>
    </ListFiltersDrawer>
  );
};
