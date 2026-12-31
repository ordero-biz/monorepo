import type { ReactNode } from 'react';
import type {
  TransferDetails,
  TransferEntry,
} from '@/lib/domain/transfers/types';
import type { useReceiveTransferForm } from './hooks/useReceiveTransferForm';

export type TransferInProgressDetailProps = {
  transfer: TransferDetails;
  onReceived: (transfer: TransferDetails) => Promise<void> | void;
  onRejected: (transfer: TransferDetails) => Promise<void> | void;
  onConflict?: () => Promise<void> | void;
};

export type ReceiveTransferEntryFormValues = {
  clientId: string;
  receivedQuantity: number | undefined;
};

export type ReceiveTransferFormValues = {
  entries: ReceiveTransferEntryFormValues[];
};

export type ReceivedTransferEntry = {
  entry: TransferEntry;
  receivedQuantity: number;
};

export type ReceiveDiscrepancy = ReceivedTransferEntry & {
  difference: number;
};

export type ReceiveSurplusUnitCost = {
  entryId: number;
  surplusUnitCost: number;
};

export type ReceiveDiscrepancies = {
  surpluses: ReceiveDiscrepancy[];
  losses: ReceiveDiscrepancy[];
};

/** `review` validates and asks for confirmation; `receive` sends the receipt. */
export type ReceiveTransferSubmitIntent = 'review' | 'receive';

export type UseReceiveTransferFormArgs = {
  transfer: TransferDetails;
  onConfirmRequired: () => void;
  onDifferencesFound: (value: ReceiveTransferFormValues) => void;
  onReceived: (transfer: TransferDetails) => Promise<void> | void;
  onConflict?: () => Promise<void> | void;
};

export type ReceiveTransferForm = ReturnType<
  typeof useReceiveTransferForm
>['form'];

export type ReceiveTransferActionsProps = {
  errorSummary: ReactNode;
  matchAllDisabled: boolean;
  pendingIntent: ReceiveTransferSubmitIntent | null;
  onMatchAllSent: () => void;
  /** Omitted for a rejected transfer, which can only be received back. */
  onReject?: () => void;
  onReceive: () => void;
  receiveLabel: string;
};

export type ReceiveReturnDialogProps = {
  transfer: Pick<
    TransferDetails,
    'transferNumber' | 'sourceWarehouse' | 'transferEntries'
  >;
  disabled: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export type ReceiveTransferDialogProps = {
  destinationWarehouseName: string;
  disabled: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};
