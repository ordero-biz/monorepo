import {
  type RejectTransferData,
  rejectTransfer,
} from '@/lib/client/api/transfers';
import { getApiErrorMessage, isApiConflict } from '@/lib/utils/apiError';

export const submitRejectTransfer = async (submitData: RejectTransferData) => {
  const result = await rejectTransfer(submitData);

  if (!result.ok) {
    return {
      ok: false,
      error: {
        isConflict: isApiConflict(result),
        fieldErrors: result.error.fieldErrors,
        formError: getApiErrorMessage(result.error),
      },
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
