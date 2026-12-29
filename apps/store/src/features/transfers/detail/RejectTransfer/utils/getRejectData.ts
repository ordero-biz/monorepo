import type { RejectTransferData } from '@/lib/client/api/transfers';
import type { RejectTransferFormValues } from '../types';

export const getRejectData = ({
  rejectionReason,
  rejectionComment,
}: RejectTransferFormValues): Omit<RejectTransferData, 'transferId'> => {
  const comment = rejectionComment.trim();

  return {
    ...(rejectionReason ? { rejectionReason } : {}),
    ...(comment ? { rejectionComment: comment } : {}),
  };
};
