import type { ProductVariantSelection } from '@/lib/domain/products/types';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';
import type { WarehouseSelection } from '@/lib/domain/warehouses/types';
import type { useSubmitSurplusForm } from './hooks/useSubmitSurplusForm';

export type SurplusWarehouseSelection = WarehouseSelection;

export type SurplusProductVariantFormValue = ProductVariantSelection;

export type SurplusUnitOfMeasurementSelection = UnitOfMeasurementSelection;

export type SurplusEntryFormValues = {
  clientId: string;
  productVariant: SurplusProductVariantFormValue | null;
  unitOfMeasurement: SurplusUnitOfMeasurementSelection | null;
  quantity: number | undefined;
  unitCost: number | undefined;
  comment: string;
};

export type SurplusFormValues = {
  warehouse: SurplusWarehouseSelection | null;
  surplusNumber: string;
  comment: string;
  surplusEntries: SurplusEntryFormValues[];
};

export type SurplusInformationProps = {
  form: ReturnType<typeof useSubmitSurplusForm>['form'];
  disabled: boolean;
};

export type SurplusEntriesProps = {
  disabled: boolean;
  entries: SurplusEntryFormValues[];
  form: ReturnType<typeof useSubmitSurplusForm>['form'];
  pendingIntent: SurplusSubmitIntent | null;
  onSaveDraft: () => void;
  onComplete: () => void;
};

export type SurplusSubmitIntent = 'draft' | 'complete';

export type SurplusActionsProps = {
  count: number;
  deleteDisabled?: boolean;
  selectedCount: number;
  onClearSelection: () => void;
  onDeleteSelected: () => void;
  total: number;
  pendingIntent: SurplusSubmitIntent | null;
  onSaveDraft: () => void;
  onComplete: () => void;
};

export type SurplusEditorFormProps = {
  form: ReturnType<typeof useSubmitSurplusForm>['form'];
  submit: ReturnType<typeof useSubmitSurplusForm>['submit'];
  submitDisabled?: boolean;
  pendingIntent: SurplusSubmitIntent | null;
};
