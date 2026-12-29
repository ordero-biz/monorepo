import type { SupplyEntryFormValues } from '../../../shared/SupplyEditorForm/types';

// Ignore UI ids and option metadata, but retain unfinished values.
export const normalizeSupplyEntry = (entry: SupplyEntryFormValues) => ({
  productVariantId: entry.productVariant?.id ?? null,
  unitOfMeasurementId: entry.unitOfMeasurement?.id ?? null,
  quantity: entry.quantity,
  unitPrice: entry.unitPrice,
  comment: entry.comment.trim(),
});
