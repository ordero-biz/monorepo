import type { LossDetails } from '@/lib/domain/losses/types';

export type UpdateLossProps = {
  loss: LossDetails;
  onDeleted?: () => Promise<void> | void;
};

export type LossDetailHeaderProps = {
  loss: LossDetails;
  onDeleted?: () => Promise<void> | void;
};
