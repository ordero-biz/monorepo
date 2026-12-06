'use client';

import { Button, Card, DataTable, Typography } from '@ordero/ui';
import { useMemo } from 'react';
import { useTablePagination } from '@/lib/hooks/useTablePagination';
import { useWarehouseTransfersQuery } from '@/lib/hooks/warehouses/useWarehouseTransfersQuery';
import { createWarehouseTransferColumns } from './transferColumns';
import type { WarehouseDetailTransfersProps } from './types';
import { WarehouseDetailListHeader } from './WarehouseDetailListHeader';
import { WarehouseDetailTransfersSummary } from './WarehouseDetailTransfersSummary';

export const WarehouseDetailTransfers = ({
  warehouseId,
  paginationInput,
  headerActions,
}: WarehouseDetailTransfersProps) => {
  const transfersQuery = useWarehouseTransfersQuery(
    warehouseId,
    paginationInput
  );
  const columns = useMemo(
    () => createWarehouseTransferColumns(warehouseId),
    [warehouseId]
  );
  const pagination = useTablePagination({
    pageMetadata: transfersQuery.data?.page,
    paginationInput,
  });

  const header = (
    <WarehouseDetailListHeader
      title="Transfers"
      total={transfersQuery.data?.page.totalElements}
      actions={headerActions}
    >
      <WarehouseDetailTransfersSummary warehouseId={warehouseId} />
    </WarehouseDetailListHeader>
  );

  if (transfersQuery.isPending || transfersQuery.isError) {
    return (
      <Card.Root>
        <Card.Content>{header}</Card.Content>
        <Card.Content>
          {transfersQuery.isPending ? (
            <Typography color="text-secondary" variant="body2">
              Loading warehouse transfers...
            </Typography>
          ) : (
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
          )}
        </Card.Content>
      </Card.Root>
    );
  }

  return (
    <DataTable
      ariaLabel="Warehouse transfers"
      columns={columns}
      data={transfersQuery.data.content}
      emptyMessage="No transfers for this warehouse yet."
      getRowId={(transfer) => String(transfer.id)}
      header={header}
      manualPagination
      pagination={pagination}
    />
  );
};
