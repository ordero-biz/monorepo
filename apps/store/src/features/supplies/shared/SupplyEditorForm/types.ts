import type { ProductVariantSelection } from '@/lib/domain/products/types';
import type { Supplier } from '@/lib/domain/suppliers/types';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';
import type { WarehouseSelection } from '@/lib/domain/warehouses/types';
import type { useSubmitSupplyForm } from './hooks/useSubmitSupplyForm';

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

/**
 * How TanStack Form registers supply entries.
 * indexed registers each cell (supplyEntries[0].quantity).
 * collection registers the entire supplyEntries array once.
 */
export type EntryFieldMode = 'indexed' | 'collection';

export type SupplyEntriesProps = {
  disabled: boolean;
  entryFieldMode: EntryFieldMode;
  form: ReturnType<typeof useSubmitSupplyForm>['form'];
  pendingIntent: SupplySubmitIntent | null;
  onFinalize: () => void;
};

export type SupplySubmitIntent = 'draft' | 'finalize';

export type SupplyActionsProps = {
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
  entryFieldMode: EntryFieldMode;
  form: ReturnType<typeof useSubmitSupplyForm>['form'];
  submit: ReturnType<typeof useSubmitSupplyForm>['submit'];
  pendingIntent: SupplySubmitIntent | null;
};
