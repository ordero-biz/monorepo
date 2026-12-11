import type { SurplusDetails } from '@/lib/domain/surpluses/types';

export type DeleteSurplusDialogProps = {
  disabled?: boolean;
  surplus: Pick<SurplusDetails, 'id' | 'surplusNumber'>;
  onDeleted?: () => void | Promise<void>;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};
