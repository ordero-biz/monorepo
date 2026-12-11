import type { SurplusDetails } from '@/lib/domain/surpluses/types';

export type UpdateSurplusProps = {
  surplus: SurplusDetails;
  onDeleted?: () => Promise<void> | void;
};

export type SurplusDetailHeaderProps = {
  surplus: SurplusDetails;
  onDeleted?: () => Promise<void> | void;
};
