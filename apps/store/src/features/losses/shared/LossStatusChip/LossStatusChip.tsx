import { LOSS_STATUS } from '@/lib/domain/losses/constants';
import { Chip } from '@/ui/index';
import type { LossStatusChipProps } from './types';

const statusLabels = {
  [LOSS_STATUS.COMPLETED]: 'Completed',
  [LOSS_STATUS.DRAFT]: 'Draft',
} as const;

export const LossStatusChip = ({ status }: LossStatusChipProps) => (
  <Chip
    color={status === LOSS_STATUS.COMPLETED ? 'primary' : 'warning'}
    size="s"
    variant="soft"
  >
    {statusLabels[status]}
  </Chip>
);
