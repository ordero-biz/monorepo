'use client';

import { useEffect, useRef } from 'react';
import { useInventoryCountsQuery } from '@/lib/hooks/inventory-counts/useInventoryCountsQuery';
import { useControlledTablePagination } from '@/lib/hooks/useTablePagination';
import { Button, Card, DataTable, Typography } from '@/ui/index';
import { columns } from './columns';
import { InventoryCountsListTableHeader } from './InventoryCountsListTableHeader';
import type { InventoryCountsListProps } from './types';

const emptyMessages = {
  default: 'No inventory counts found.',
  filters: 'No inventory counts match these filters.',
} as const;

export const InventoryCountsList = ({
  filter,
  onClearFilters,
  pagination,
  paginationInput,
  statusFilter,
  warehouseFilter,
}: InventoryCountsListProps) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const restoreHeadingFocusRef = useRef(false);
  const inventoryCountsQuery = useInventoryCountsQuery(paginationInput, filter);

  useEffect(() => {
    if (
      !restoreHeadingFocusRef.current ||
      inventoryCountsQuery.status === 'pending'
    ) {
      return;
    }

    restoreHeadingFocusRef.current = false;

    // Avoid stealing focus if the user moved elsewhere while loading.
    if (document.activeElement === document.body) {
      headingRef.current?.focus();
    }
  }, [inventoryCountsQuery.status]);

  const tablePagination = useControlledTablePagination({
    isPlaceholderData: inventoryCountsQuery.isPlaceholderData,
    pageMetadata: inventoryCountsQuery.data?.page,
    pagination,
  });

  const clearStatus = () => statusFilter.onValueChange();

  const clearWarehouse = () => warehouseFilter.onValueChange(null);

  const clearFromError = (clear: () => void) => () => {
    // Keep focus on the heading when clearing exits the error card and unmounts Retry.
    restoreHeadingFocusRef.current = true;
    clear();
  };

  if (inventoryCountsQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <InventoryCountsListTableHeader
            headingRef={headingRef}
            onClearFilters={onClearFilters}
            onClearStatus={clearStatus}
            onClearWarehouse={clearWarehouse}
            status="pending"
            statusFilter={statusFilter}
            warehouseFilter={warehouseFilter}
          />
        </Card.Content>
        <Card.Content>
          <Typography color="text-secondary" variant="body2">
            Loading inventory counts...
          </Typography>
        </Card.Content>
      </Card.Root>
    );
  }

  if (inventoryCountsQuery.isError) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <InventoryCountsListTableHeader
            headingRef={headingRef}
            onClearFilters={clearFromError(onClearFilters)}
            onClearStatus={clearFromError(clearStatus)}
            onClearWarehouse={clearFromError(clearWarehouse)}
            status="error"
            statusFilter={statusFilter}
            warehouseFilter={warehouseFilter}
          />
        </Card.Content>
        <Card.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Typography variant="body2">
              We couldn&apos;t load your inventory counts right now.
            </Typography>
            <div>
              <Button
                color="inherit"
                onClick={() => inventoryCountsQuery.refetch()}
                size="s"
                type="button"
              >
                Retry
              </Button>
            </div>
          </div>
        </Card.Content>
      </Card.Root>
    );
  }

  return (
    <DataTable
      ariaLabel="Inventory counts list"
      columns={columns}
      data={inventoryCountsQuery.data.content}
      emptyMessage={filter ? emptyMessages.filters : emptyMessages.default}
      getRowId={(row) => String(row.id)}
      header={
        <InventoryCountsListTableHeader
          headingRef={headingRef}
          isFiltered={Boolean(filter)}
          isPlaceholderData={inventoryCountsQuery.isPlaceholderData}
          onClearFilters={onClearFilters}
          onClearStatus={clearStatus}
          onClearWarehouse={clearWarehouse}
          resultsCount={inventoryCountsQuery.data.page.totalElements}
          status="ready"
          statusFilter={statusFilter}
          warehouseFilter={warehouseFilter}
        />
      }
      manualPagination
      pagination={tablePagination}
    />
  );
};
