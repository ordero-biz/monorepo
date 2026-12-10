import type { LossEntryFormValues } from '../../../shared/LossEditorForm/types';

// Ignore UI ids, stock snapshots, and option metadata, but retain unfinished values.
export const normalizeLossEntry = (entry: LossEntryFormValues) => ({
  productVariantId: entry.stockItem?.productVariant.id ?? null,
  unitOfMeasurementId: entry.stockItem?.unitOfMeasurement.id ?? null,
  quantity: entry.quantity ?? null,
  comment: entry.comment.trim(),
});
