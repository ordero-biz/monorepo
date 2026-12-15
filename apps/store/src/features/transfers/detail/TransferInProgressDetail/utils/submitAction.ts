import {
  type AcceptTransferData,
  acceptTransfer,
} from '@/lib/client/api/transfers';

export const submitReceiveTransfer = (submitData: AcceptTransferData) =>
  acceptTransfer(submitData);
