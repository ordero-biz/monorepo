import type { ReactNode } from 'react';
import type { CollectionBlurStore } from '@/lib/components/EditableCollection';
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

export type SupplyEntriesProps = {
  disabled: boolean;
  blurredFields: CollectionBlurStore;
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
  blurredFields: CollectionBlurStore;
  form: ReturnType<typeof useSubmitSupplyForm>['form'];
  submit: ReturnType<typeof useSubmitSupplyForm>['submit'];
  pendingIntent: SupplySubmitIntent | null;
};

export type SupplyTableRow = Pick<
  SupplyEntryFormValues,
  'clientId' | 'productVariant'
>;
