import { Chip, DataTableCell, DataTableColumnHeader } from '@ordero/ui';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { createTransferColumns } from '@/features/transfers/shared/TransferTable';
import type { Transfer } from '@/lib/domain/transfers/types';
import { WAREHOUSE_TRANSFER_DIRECTION } from '@/lib/domain/warehouses/constants';
import { getWarehouseTransferMovementDirection } from '@/lib/domain/warehouses/transferDirection';

export const createWarehouseTransferColumns = (warehouseId: string | number) =>
  createTransferColumns<Transfer>({
    contextColumns: [
      {
        id: 'direction',
        enableSorting: false,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="Warehouse" />
        ),
        cell: ({ row }) => {
          const isDestination =
            String(row.original.destinationWarehouse.id) ===
            String(warehouseId);
          const counterpart = isDestination
            ? row.original.sourceWarehouse
            : row.original.destinationWarehouse;
          const isIncoming =
            getWarehouseTransferMovementDirection(
              isDestination
                ? WAREHOUSE_TRANSFER_DIRECTION.incoming
                : WAREHOUSE_TRANSFER_DIRECTION.outgoing,
              row.original.status
            ) === WAREHOUSE_TRANSFER_DIRECTION.incoming;

          return (
            <DataTableCell>
              <span className="inline-flex items-center gap-[var(--space-2)]">
                {isIncoming ? (
                  <Chip
                    color="success"
                    size="s"
                    startIcon={<ArrowDownLeft aria-hidden="true" />}
                    variant="soft"
                  >
                    In
                  </Chip>
                ) : (
                  <Chip
                    color="info"
                    size="s"
                    startIcon={<ArrowUpRight aria-hidden="true" />}
                    variant="soft"
                  >
                    Out
                  </Chip>
                )}
                {counterpart.name}
              </span>
            </DataTableCell>
          );
        },
      },
    ],
  });
