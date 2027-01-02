import type { ReactNode, Ref } from 'react';
import type { CollectionBlurStore } from '@/lib/components/EditableCollection';
import type { InventoryCountDetails } from '@/lib/domain/inventory-counts/types';
import type {
  WarehouseProductSelection,
  WarehouseSelection,
} from '@/lib/domain/warehouses/types';
import type { MappedFormApiError } from '@/lib/utils/form/error/mapApiFormError';
import type { useSubmitInventoryCountForm } from './hooks/useSubmitInventoryCountForm';

export type InventoryCountWarehouseSelection = WarehouseSelection;

/** One stock line of the count warehouse: a product variant in one unit. */
export type InventoryCountStockItemSelection = WarehouseProductSelection;

export type InventoryCountEntryFormValues = {
  clientId: string;
  stockItem: InventoryCountStockItemSelection | null;
  actualQuantity: number | undefined;
  comment: string;
};

export type InventoryCountFormValues = {
  warehouse: InventoryCountWarehouseSelection | null;
  inventoryCountNumber: string;
  comment: string;
  inventoryCountEntries: InventoryCountEntryFormValues[];
};

export type InventoryCountForm = ReturnType<
  typeof useSubmitInventoryCountForm
>['form'];

export type InventoryCountSubmitResult =
  | { ok: true; data: InventoryCountDetails }
  | { ok: false; error: MappedFormApiError };

export type UseSubmitInventoryCountFormArgs = {
  defaultValues: InventoryCountFormValues;
  successMessage: string;
  submitAction: (
    value: InventoryCountFormValues
  ) => Promise<InventoryCountSubmitResult>;
  onSaved: (inventoryCount: InventoryCountDetails) => Promise<void> | void;
};

export type InventoryCountTableRow = Pick<
  InventoryCountEntryFormValues,
  'clientId' | 'stockItem'
>;

export type InventoryCountEditorFormProps = {
  blurredFields: CollectionBlurStore;
  form: InventoryCountForm;
  submit: ReturnType<typeof useSubmitInventoryCountForm>['submit'];
  onWarehouseChange: (
    warehouse: InventoryCountWarehouseSelection | null
  ) => void;
  warehouseRef?: Ref<HTMLInputElement>;
  children?: ReactNode;
};

export type InventoryCountInformationProps = {
  disabled: boolean;
  form: InventoryCountForm;
  onWarehouseChange: (
    warehouse: InventoryCountWarehouseSelection | null
  ) => void;
  warehouseRef?: Ref<HTMLInputElement>;
};

export type PendingWarehouseChange = {
  warehouse: InventoryCountWarehouseSelection | null;
};

export type WarehouseChangeDialogProps = {
  pendingChange: PendingWarehouseChange | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export type InventoryCountEntriesProps = {
  disabled: boolean;
  blurredFields: CollectionBlurStore;
  form: InventoryCountForm;
};

export type InventoryCountActionsProps = {
  count: number;
  errorSummary?: ReactNode;
  deleteDisabled?: boolean;
  isSubmitting: boolean;
  selectedCount: number;
  onClearSelection: () => void;
  onDeleteSelected: () => void;
};
