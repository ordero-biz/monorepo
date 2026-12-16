import {
  TRANSFER_STATUS,
  TRANSFER_STATUS_LABELS,
} from '@/lib/domain/transfers/constants';
import { Chip } from '@/ui/index';
import type { TransferStatusChipProps } from './types';

const statusColors = {
  [TRANSFER_STATUS.DRAFT]: 'warning',
  [TRANSFER_STATUS.IN_TRANSIT]: 'info',
  [TRANSFER_STATUS.REJECTED]: 'error',
  [TRANSFER_STATUS.COMPLETED]: 'primary',
  [TRANSFER_STATUS.RETURNED]: 'inherit',
} as const;

const InTransitIndicator = () => (
  <span aria-hidden="true" className="relative flex size-[var(--space-0-75)]">
    <span className="absolute inline-flex size-full animate-ping rounded-full bg-[var(--info-main)] opacity-75 motion-reduce:animate-none" />
    <span className="relative inline-flex size-[var(--space-0-75)] rounded-full bg-[var(--info-main)]" />
  </span>
);

export const TransferStatusChip = ({ status }: TransferStatusChipProps) => (
  <Chip
    color={statusColors[status]}
    size="s"
    startIcon={
      status === TRANSFER_STATUS.IN_TRANSIT ? <InTransitIndicator /> : undefined
    }
    variant="soft"
  >
    {TRANSFER_STATUS_LABELS[status]}
  </Chip>
);
