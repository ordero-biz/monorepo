import {
  INVENTORY_COUNT_STATUS,
  INVENTORY_COUNT_STATUS_LABELS,
} from '@/lib/domain/inventory-counts/constants';
import { Chip } from '@/ui/index';
import type { InventoryCountStatusChipProps } from './types';

const statusColors = {
  [INVENTORY_COUNT_STATUS.COMPLETED]: 'primary',
  [INVENTORY_COUNT_STATUS.DRAFT]: 'warning',
  [INVENTORY_COUNT_STATUS.IN_PROGRESS]: 'info',
} as const;

export const InventoryCountStatusChip = ({
  status,
}: InventoryCountStatusChipProps) => (
  <Chip color={statusColors[status]} size="s" variant="soft">
    {INVENTORY_COUNT_STATUS_LABELS[status]}
  </Chip>
);
