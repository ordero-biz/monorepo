import type { TransferDetails } from '@/lib/domain/transfers/types';
import type { useReceiveTransferForm } from './hooks/useReceiveTransferForm';

export type TransferInProgressDetailProps = {
  transfer: TransferDetails;
};

export type ReceiveTransferEntryFormValues = {
  entryId: number;
  receivedQuantity: number | undefined;
};

export type ReceiveTransferFormValues = {
  entries: ReceiveTransferEntryFormValues[];
};

export type ReceiveTransferForm = ReturnType<typeof useReceiveTransferForm>;
