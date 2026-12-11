import type { TransferDetails } from '@/lib/domain/transfers/types';
import type { useReceiveTransferForm } from './hooks/useReceiveTransferForm';

export type TransferInProgressDetailProps = {
  transfer: TransferDetails;
  onReceived: (transfer: TransferDetails) => Promise<void> | void;
};

export type ReceiveTransferEntryFormValues = {
  entryId: number;
  receivedQuantity: number | undefined;
};

export type ReceiveTransferFormValues = {
  entries: ReceiveTransferEntryFormValues[];
};

/** `review` validates and asks for confirmation; `receive` accepts the transfer. */
export type ReceiveTransferSubmitIntent = 'review' | 'receive';

export type UseReceiveTransferFormArgs = {
  transfer: TransferDetails;
  onConfirmRequired: () => void;
  onReceived: (transfer: TransferDetails) => Promise<void> | void;
};

export type ReceiveTransferForm = ReturnType<
  typeof useReceiveTransferForm
>['form'];

export type ReceiveTransferActionsProps = {
  matchAllDisabled: boolean;
  pendingIntent: ReceiveTransferSubmitIntent | null;
  onMatchAllSent: () => void;
  onReceive: () => void;
};

export type ReceiveTransferDialogProps = {
  destinationWarehouseName: string;
  disabled: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};
