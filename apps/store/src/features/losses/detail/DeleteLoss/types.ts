import type { LossDetails } from '@/lib/domain/losses/types';

export type DeleteLossDialogProps = {
  disabled?: boolean;
  loss: Pick<LossDetails, 'id' | 'lossNumber'>;
  onDeleted?: () => void | Promise<void>;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};
