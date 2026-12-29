import type { ApiResult } from '@ordero/api-types';
import type { ReactNode, Ref } from 'react';
import type { CollectionBlurStore } from '@/lib/components/EditableCollection';
import type { LossDetails, LossStatus } from '@/lib/domain/losses/types';
import type {
  WarehouseProductSelection,
  WarehouseSelection,
} from '@/lib/domain/warehouses/types';
import type { useSubmitLossForm } from './hooks/useSubmitLossForm';

export type LossWarehouseSelection = WarehouseSelection;

/** One stock line of the loss warehouse: a product variant in one unit. */
export type LossStockItemSelection = WarehouseProductSelection;

export type LossEntryFormValues = {
  clientId: string;
  stockItem: LossStockItemSelection | null;
  quantity: number | undefined;
  comment: string;
};

export type LossFormValues = {
  warehouse: LossWarehouseSelection | null;
  lossNumber: string;
  comment: string;
  lossEntries: LossEntryFormValues[];
};

export type LossSubmitIntent = 'draft' | 'complete';

export type LossForm = ReturnType<typeof useSubmitLossForm>['form'];

export type UseSubmitLossFormArgs = {
  defaultValues: LossFormValues;
  draftSuccessMessage: string;
  submitAction: (args: {
    value: LossFormValues;
    status: LossStatus;
  }) => Promise<ApiResult<LossDetails> | null>;
  onSaved: (loss: LossDetails) => Promise<void> | void;
};

export type LossTableRow = Pick<LossEntryFormValues, 'clientId' | 'stockItem'>;
export type LossEditorFormProps = {
  blurredFields: CollectionBlurStore;
  form: LossForm;
  submit: ReturnType<typeof useSubmitLossForm>['submit'];
  submitDisabled?: boolean;
  pendingIntent: LossSubmitIntent | null;
  onWarehouseChange: (warehouse: LossWarehouseSelection | null) => void;
  warehouseRef?: Ref<HTMLInputElement>;
  children?: ReactNode;
};

export type LossInformationProps = {
  disabled: boolean;
  form: LossForm;
  onWarehouseChange: (warehouse: LossWarehouseSelection | null) => void;
  warehouseRef?: Ref<HTMLInputElement>;
};

export type PendingWarehouseChange = {
  warehouse: LossWarehouseSelection | null;
};

export type WarehouseChangeDialogProps = {
  pendingChange: PendingWarehouseChange | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export type LossEntriesProps = {
  disabled: boolean;
  blurredFields: CollectionBlurStore;
  form: LossForm;
  pendingIntent: LossSubmitIntent | null;
  onComplete: () => void;
};

export type LossActionsProps = {
  count: number;
  errorSummary?: ReactNode;
  deleteDisabled?: boolean;
  selectedCount: number;
  onClearSelection: () => void;
  onDeleteSelected: () => void;
  pendingIntent: LossSubmitIntent | null;
  onComplete: () => void;
};
