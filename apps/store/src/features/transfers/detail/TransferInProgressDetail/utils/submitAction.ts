import {
  type AcceptTransferData,
  acceptTransfer,
  receiveTransferReturn,
} from '@/lib/client/api/transfers';

export const submitReceiveTransfer = (submitData: AcceptTransferData) =>
  acceptTransfer(submitData);

export const submitReceiveReturn = (submitData: AcceptTransferData) =>
  receiveTransferReturn(submitData);
