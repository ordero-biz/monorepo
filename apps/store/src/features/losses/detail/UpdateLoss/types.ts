import type { LossDetails } from '@/lib/domain/losses/types';

export type UpdateLossProps = {
  loss: LossDetails;
  onDeleted?: () => Promise<void> | void;
};

export type LossDetailHeaderProps = {
  isDeleteDialogOpen: boolean;
  isSubmitting: boolean;
  loss: LossDetails;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onDeleted?: () => Promise<void> | void;
};
