import type { ApiResult } from '@ordero/api-types';
import type { ReactNode, Ref, RefObject } from 'react';
import type { CollectionBlurStore } from '@/lib/components/EditableCollection';
import type {
  TransferDetails,
  TransferStatus,
} from '@/lib/domain/transfers/types';
import type {
  WarehouseProductSelection,
  WarehouseSelection,
} from '@/lib/domain/warehouses/types';
import type { useSubmitTransferForm } from './hooks/useSubmitTransferForm';

export type TransferWarehouseSelection = WarehouseSelection;

/** One stock line of the source warehouse: a product variant in one unit. */
export type TransferStockItemSelection = WarehouseProductSelection;

export type TransferEntryFormValues = {
  clientId: string;
  stockItem: TransferStockItemSelection | null;
  quantity: number | undefined;
  comment: string;
};

export type TransferFormValues = {
  transferNumber: string;
  sourceWarehouse: TransferWarehouseSelection | null;
  destinationWarehouse: TransferWarehouseSelection | null;
  comment: string;
  transferEntries: TransferEntryFormValues[];
};

export type TransferSubmitIntent = 'draft' | 'transfer';

export type TransferForm = ReturnType<typeof useSubmitTransferForm>['form'];

export type UseSubmitTransferFormArgs = {
  defaultValues: TransferFormValues;
  draftSuccessMessage: string;
  submitAction: (args: {
    value: TransferFormValues;
    status: TransferStatus;
  }) => Promise<ApiResult<TransferDetails> | null>;
  onSaved: (transfer: TransferDetails) => Promise<void> | void;
};

export type TransferEditorFormProps = {
  blurredFields: CollectionBlurStore;
  form: TransferForm;
  submit: ReturnType<typeof useSubmitTransferForm>['submit'];
  pendingIntent: TransferSubmitIntent | null;
  onSourceWarehouseChange: (
    warehouse: TransferWarehouseSelection | null
  ) => void;
  sourceWarehouseRef: RefObject<HTMLInputElement | null>;
  /** Saved draft estimate; omitted while the transfer is being created. */
  estimatedValue?: TransferDetails['totalPrice'];
  created?: string | null;
  updated?: string | null;
  children?: ReactNode;
};

export type TransferInformationProps = {
  disabled: boolean;
  estimatedValue?: TransferDetails['totalPrice'];
  form: TransferForm;
  onSourceWarehouseChange: (
    warehouse: TransferWarehouseSelection | null
  ) => void;
  sourceWarehouseRef?: Ref<HTMLInputElement>;
  created?: string | null;
  updated?: string | null;
};

export type PendingSourceWarehouseChange = {
  warehouse: TransferWarehouseSelection | null;
};

export type SourceWarehouseChangeDialogProps = {
  pendingChange: PendingSourceWarehouseChange | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export type StartTransferDialogProps = {
  disabled?: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
};

export type TransferTableRow = Pick<
  TransferEntryFormValues,
  'clientId' | 'stockItem'
>;

export type TransferEntriesProps = {
  sourceWarehouseRef: TransferEditorFormProps['sourceWarehouseRef'];
  disabled: boolean;
  blurredFields: CollectionBlurStore;
  form: TransferForm;
  pendingIntent: TransferSubmitIntent | null;
  onTransfer: () => void;
};

export type TransferActionsProps = {
  errorSummary: ReactNode;
  deleteDisabled: boolean;
  selectedCount: number;
  onClearSelection: () => void;
  onDeleteSelected: () => void;
  pendingIntent: TransferSubmitIntent | null;
  onTransfer: () => void;
};

export type TransferWarehouseReviewDialogProps = {
  onClose: () => void;
  onSelect: (warehouse: TransferWarehouseSelection) => void;
  warehouse: TransferWarehouseSelection | null;
};

export type ReviewTransferWarehouseProps = {
  onBusyChange: (isActivating: boolean) => void;
  onSelect: (warehouse: TransferWarehouseSelection) => void;
  warehouse: TransferWarehouseSelection;
};
