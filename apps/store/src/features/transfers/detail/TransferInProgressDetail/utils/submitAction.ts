import {
  type AcceptTransferData,
  acceptTransfer,
  receiveTransferReturn,
} from '@/lib/client/api/transfers';
import { isApiConflict } from '@/lib/utils/apiError';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';

const mapReceiveTransferResult = (
  result: Awaited<ReturnType<typeof acceptTransfer>>
) => {
  if (!result.ok) {
    return {
      ok: false,
      error: {
        isConflict: isApiConflict(result),
        ...mapApiFormError(result.error),
      },
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};

export const submitReceiveTransfer = async (submitData: AcceptTransferData) =>
  mapReceiveTransferResult(await acceptTransfer(submitData));

export const submitReceiveReturn = async (submitData: AcceptTransferData) =>
  mapReceiveTransferResult(await receiveTransferReturn(submitData));
