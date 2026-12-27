import type { ReactNode, RefObject } from 'react';
import type { ProductVariantSelection } from '@/lib/domain/products/types';
import type { Supplier } from '@/lib/domain/suppliers/types';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';
import type { WarehouseSelection } from '@/lib/domain/warehouses/types';
import type { useSubmitSupplyForm } from './hooks/useSubmitSupplyForm';
import type { EntryBlurStore } from './utils/entryBlur';
import type { SupplyEntryValidatedField } from './validations';

export type EntryKey = SupplyEntryValidatedField | 'comment';

export type SupplySupplierSelection = Pick<Supplier, 'id' | 'name' | 'status'>;

export type SupplyWarehouseSelection = WarehouseSelection;

export type SupplyProductVariantFormValue = ProductVariantSelection;

export type SupplyUnitOfMeasurementSelection = UnitOfMeasurementSelection;

export type SupplyEntryFormValues = {
  clientId: string;
  productVariant: SupplyProductVariantFormValue | null;
  unitOfMeasurement: SupplyUnitOfMeasurementSelection | null;
  quantity: number | undefined;
  unitPrice: number | undefined;
  comment: string;
};

export type SupplyFormValues = {
  supplier: SupplySupplierSelection | null;
  warehouse: SupplyWarehouseSelection | null;
  supplyNumber: string;
  supplierInvoiceNumber: string;
  comment: string;
  supplyEntries: SupplyEntryFormValues[];
};

export type SupplyInformationProps = {
  form: ReturnType<typeof useSubmitSupplyForm>['form'];
  disabled: boolean;
};

// The table owns row identity and labels. Editable values belong to form fields.
export type SupplyTableRow = Pick<
  SupplyEntryFormValues,
  'clientId' | 'productVariant'
>;

export type SupplyEntriesProps = {
  disabled: boolean;
  blurredFields: EntryBlurStore;
  form: ReturnType<typeof useSubmitSupplyForm>['form'];
  pendingIntent: SupplySubmitIntent | null;
  onFinalize: () => void;
};

export type SupplySubmitIntent = 'draft' | 'finalize';

export type SupplyActionsProps = {
  errorSummary?: ReactNode;
  count: number;
  deleteDisabled?: boolean;
  selectedCount: number;
  onClearSelection: () => void;
  onDeleteSelected: () => void;
  total: number;
  pendingIntent: SupplySubmitIntent | null;
  onFinalize: () => void;
};

export type SupplyEditorFormProps = {
  blurredFields: EntryBlurStore;
  form: ReturnType<typeof useSubmitSupplyForm>['form'];
  submit: ReturnType<typeof useSubmitSupplyForm>['submit'];
  pendingIntent: SupplySubmitIntent | null;
};

export type CollectionCellProps = {
  form: SupplyEntriesProps['form'];
  index: number;
  clientId: string;
  blurredFields: SupplyEntriesProps['blurredFields'];
};

export type EntryControlProps<K extends EntryKey> = {
  index: number;
  name: string;
  disabled: boolean;
  errorText?: string;
  value: SupplyEntryFormValues[K];
  onBlur: () => void;
  onValueChange: (value: SupplyEntryFormValues[K]) => void;
};

export type EntryErrorSummaryProps = Pick<
  SupplyEntriesProps,
  'form' | 'disabled'
> & {
  bodyRef: RefObject<HTMLTableSectionElement | null>;
  entries: SupplyTableRow[];
  pinRow: (id: string) => void;
};

export type GetColumnsArgs = {
  blurredFields: SupplyEntriesProps['blurredFields'];
  form: SupplyEntriesProps['form'];
  onDeleteEntry: (clientId: string) => Promise<void>;
};
