'use client';

import { Button, Card, DataTable, Typography } from '@ordero/ui';
import { useMemo } from 'react';
import { useListSearchParams } from '@/lib/hooks/useListSearchParams';
import { useControlledTablePagination } from '@/lib/hooks/useTablePagination';
import { useWarehouseTransfersQuery } from '@/lib/hooks/warehouses/useWarehouseTransfersQuery';
import { useWarehouseTransferFilter } from './hooks/useWarehouseTransferFilter';
import { createWarehouseTransferColumns } from './transferColumns';
import type { WarehouseDetailTransfersProps } from './types';
import { WarehouseDetailListHeader } from './WarehouseDetailListHeader';
import { WarehouseDetailTransfersSummary } from './WarehouseDetailTransfersSummary';

export const WarehouseDetailTransfers = ({
  warehouseId,
  paginationInput,
  headerActions,
}: WarehouseDetailTransfersProps) => {
  const {
    page,
    paginationInput: currentPaginationInput,
    resetPagination,
    searchParams,
    setPagination,
    size,
  } = useListSearchParams({ paginationInput });
  const { filter, setFilter } = useWarehouseTransferFilter({
    resetPagination,
    searchParams,
  });
  const transfersQuery = useWarehouseTransfersQuery(
    warehouseId,
    currentPaginationInput,
    filter
  );
  const columns = useMemo(
    () => createWarehouseTransferColumns(warehouseId),
    [warehouseId]
  );
  const pagination = useControlledTablePagination({
    isPlaceholderData: transfersQuery.isPlaceholderData,
    pageMetadata: transfersQuery.data?.page,
    pagination: { page, setPagination, size },
  });

  const header = (
    <div className="flex w-full min-w-0 flex-col gap-[var(--space-2)]">
      <WarehouseDetailListHeader
        title="Transfers"
        total={transfersQuery.data?.page.totalElements}
        isLoading={transfersQuery.isPlaceholderData}
        actions={headerActions}
      />
      <WarehouseDetailTransfersSummary
        filter={filter}
        onFilterChange={setFilter}
        warehouseId={warehouseId}
      />
    </div>
  );

  if (transfersQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>{header}</Card.Content>
        <Card.Content>
          <Typography color="text-secondary" variant="body2">
            Loading warehouse transfers...
          </Typography>
        </Card.Content>
      </Card.Root>
    );
  }

  if (transfersQuery.isError) {
    return (
      <Card.Root variant="filled">
        <Card.Content>{header}</Card.Content>
        <Card.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Typography variant="body2">
              We couldn&apos;t load this warehouse&apos;s transfers right now.
            </Typography>
            <div>
              <Button
                color="inherit"
                onClick={() => transfersQuery.refetch()}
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
      ariaLabel="Warehouse transfers"
      columns={columns}
      data={transfersQuery.data.content}
      emptyMessage={
        filter
          ? 'No transfers match this filter.'
          : 'No transfers for this warehouse yet.'
      }
      getRowId={(transfer) => String(transfer.id)}
      header={header}
      manualPagination
      pagination={pagination}
    />
  );
};
