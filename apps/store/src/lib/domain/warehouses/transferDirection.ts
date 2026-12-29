import { TRANSFER_STATUS } from '@/lib/domain/transfers/constants';
import type { TransferStatus } from '@/lib/domain/transfers/types';
import { WAREHOUSE_TRANSFER_DIRECTION } from './constants';
import type { WarehouseTransferDirection } from './types';

// Rejected products travel back to the source warehouse, so the way the goods
// move is the opposite of the transfer's own direction. The mapping is its own
// inverse: it also turns a goods movement back into the transfer direction.
export const getWarehouseTransferMovementDirection = (
  direction: WarehouseTransferDirection,
  status: TransferStatus
): WarehouseTransferDirection => {
  if (status !== TRANSFER_STATUS.REJECTED) return direction;

  return direction === WAREHOUSE_TRANSFER_DIRECTION.incoming
    ? WAREHOUSE_TRANSFER_DIRECTION.outgoing
    : WAREHOUSE_TRANSFER_DIRECTION.incoming;
};
