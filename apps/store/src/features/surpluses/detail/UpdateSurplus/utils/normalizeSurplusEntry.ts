import type { SurplusEntryFormValues } from '../../../shared/SurplusEditorForm/types';

// Ignore UI ids and option metadata, but retain unfinished values.
export const normalizeSurplusEntry = (entry: SurplusEntryFormValues) => ({
  productVariantId: entry.productVariant?.id ?? null,
  unitOfMeasurementId: entry.unitOfMeasurement?.id ?? null,
  quantity: entry.quantity,
  unitCost: entry.unitCost,
  comment: entry.comment.trim(),
});
