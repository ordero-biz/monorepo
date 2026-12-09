import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import { Chip } from '@/ui/index';
import type { SurplusStatusChipProps } from './types';

const statusLabels = {
  [SURPLUS_STATUS.COMPLETED]: 'Completed',
  [SURPLUS_STATUS.DRAFT]: 'Draft',
} as const;

export const SurplusStatusChip = ({ status }: SurplusStatusChipProps) => (
  <Chip
    color={status === SURPLUS_STATUS.COMPLETED ? 'primary' : 'warning'}
    size="s"
    variant="soft"
  >
    {statusLabels[status]}
  </Chip>
);
