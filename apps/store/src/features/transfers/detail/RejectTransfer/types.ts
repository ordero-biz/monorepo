import type { TransferDetails } from '@/lib/domain/transfers/types';
import type { useRejectTransferForm } from './hooks/useRejectTransferForm';

export type RejectTransferDialogProps = {
  transfer: Pick<
    TransferDetails,
    'id' | 'transferNumber' | 'sourceWarehouse' | 'destinationWarehouse'
  >;
  onRejected: (transfer: TransferDetails) => Promise<void> | void;
  onConflict?: () => Promise<void> | void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
};

export type RejectTransferFormValues = {
  rejectionReason: string | null;
  rejectionComment: string;
};

export type UseRejectTransferFormArgs = {
  transferId: number;
  onRejected: (transfer: TransferDetails) => Promise<void> | void;
  onConflict?: () => Promise<void> | void;
};

export type RejectTransferForm = ReturnType<
  typeof useRejectTransferForm
>['form'];

export type RejectTransferFormDialogContentProps = {
  form: RejectTransferForm;
};
