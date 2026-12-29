import type { SurplusDetails } from '@/lib/domain/surpluses/types';

export type UpdateSurplusProps = {
  surplus: SurplusDetails;
  onDeleted?: () => Promise<void> | void;
};

export type SurplusDetailHeaderProps = {
  isDeleteDialogOpen: boolean;
  isSubmitting: boolean;
  onDeleteDialogOpenChange: (open: boolean) => void;
  surplus: SurplusDetails;
  onDeleted?: () => Promise<void> | void;
};
