import {
  type RejectTransferData,
  rejectTransfer,
} from '@/lib/client/api/transfers';
import { isApiConflict } from '@/lib/utils/apiError';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type { RejectTransferFormValues } from '../types';

type RejectTransferFieldName = keyof RejectTransferFormValues;

export const submitRejectTransfer = async (submitData: RejectTransferData) => {
  const result = await rejectTransfer(submitData);

  if (!result.ok) {
    return {
      ok: false,
      error: {
        isConflict: isApiConflict(result),
        ...mapApiFormError<RejectTransferFieldName>(result.error),
      },
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
