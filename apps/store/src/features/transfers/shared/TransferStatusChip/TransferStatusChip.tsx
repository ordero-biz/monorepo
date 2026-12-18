import { cn } from '@ordero/ui';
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

const activeIndicatorClassByStatus = {
  [TRANSFER_STATUS.IN_TRANSIT]: 'bg-[var(--info-main)]',
  [TRANSFER_STATUS.REJECTED]: 'bg-[var(--error-main)]',
} as const;

const ActiveStatusIndicator = ({ dotClassName }: { dotClassName: string }) => (
  <span aria-hidden="true" className="relative flex size-[var(--space-0-75)]">
    <span
      className={cn(
        'absolute inline-flex size-full animate-ping rounded-full opacity-75 motion-reduce:animate-none',
        dotClassName
      )}
    />
    <span
      className={cn(
        'relative inline-flex size-[var(--space-0-75)] rounded-full',
        dotClassName
      )}
    />
  </span>
);

export const TransferStatusChip = ({ status }: TransferStatusChipProps) => {
  const indicatorClass =
    status in activeIndicatorClassByStatus
      ? activeIndicatorClassByStatus[
          status as keyof typeof activeIndicatorClassByStatus
        ]
      : undefined;

  return (
    <Chip
      color={statusColors[status]}
      size="s"
      startIcon={
        indicatorClass ? (
          <ActiveStatusIndicator dotClassName={indicatorClass} />
        ) : undefined
      }
      variant="soft"
    >
      {TRANSFER_STATUS_LABELS[status]}
    </Chip>
  );
};
