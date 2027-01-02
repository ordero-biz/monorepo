import { createEditableCollection } from '@/lib/components/EditableCollection';
import type { CreateProductVariantValues, ReviewVariant } from '../types';

// Review order is immutable. An attribute edit can change the combination,
// so the identity comes from the original generation slot, never its values.
export const toReviewVariants = (
  variants: CreateProductVariantValues[]
): ReviewVariant[] =>
  variants.map((variant, index) => ({ ...variant, clientId: String(index) }));

// Product-specific rules need peer values and the product status.
export const variantCollection = createEditableCollection<
  'productVariants',
  ReviewVariant,
  never
>({
  name: 'productVariants',
  fields: {
    name: 'editOnly',
    sku: 'editOnly',
    barcode: 'editOnly',
    unitOfMeasurement: 'editOnly',
    status: 'editOnly',
    attributeValueIds: 'editOnly',
    description: 'editOnly',
  },
  isBlank: (_entry: ReviewVariant) => false,
  validate: () => undefined,
  mapField: (field) =>
    field.replace(/^unitOfMeasurementId$/, 'unitOfMeasurement'),
  mapHeader: (path) => path.replace(/^categoryId$/, 'category'),
});

export const mapVariantErrors = (
  variants: ReviewVariant[],
  fieldErrors: Record<string, string>
) =>
  variantCollection.mapFieldErrors({
    currentEntries: variants,
    submittedEntryIds: variants.map((row) => row.clientId),
    fieldErrors,
  });

export const selectVariantErrors = variantCollection.selectFormErrors;
