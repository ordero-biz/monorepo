import {
  type CollectionEdit,
  createEditableCollection,
  type EditableKey,
  updateErrors,
} from '@/lib/components/EditableCollection';
import type {
  CreateProductVariantValues,
  ProductVariantsCreationFormApi,
  ReviewVariant,
} from '../types';

// Review order is immutable. An attribute edit can change the combination,
// so the identity comes from the original generation slot, never its values.
export const toReviewVariants = (
  variants: CreateProductVariantValues[]
): ReviewVariant[] =>
  variants.map((variant, index) => ({ ...variant, clientId: String(index) }));

// Product validation spans rows (duplicate identifiers and combinations)
// and the parent status. The form validator owns all client errors.
const collection = createEditableCollection<
  'productVariants',
  ReviewVariant,
  never
>({
  name: 'productVariants',
  fields: {
    name: 'editOnly',
    sku: 'editOnly',
    barcode: 'editOnly',
    status: 'editOnly',
    attributeValueIds: 'editOnly',
    description: 'editOnly',
  },
  isBlank: (_entry: ReviewVariant) => false,
  validate: () => undefined,
  mapField: (field) => field,
  mapHeader: (path) => path,
});

export const mapVariantErrors = (
  variants: ReviewVariant[],
  fieldErrors: Record<string, string>
) =>
  collection.mapFieldErrors({
    currentEntries: variants,
    submittedEntryIds: variants.map((row) => row.clientId),
    fieldErrors,
  });

export const selectVariantErrors = (
  state: ProductVariantsCreationFormApi['state']
) => {
  const errors = state.fieldMeta.productVariants?.errorMap;
  return { onChange: errors?.onDynamic, onSubmit: errors?.onSubmit };
};

export const editVariant = <Key extends EditableKey<ReviewVariant>>(
  form: ProductVariantsCreationFormApi,
  change: CollectionEdit<ReviewVariant, Key>,
  validation: 'change' | 'defer' = 'change'
) => {
  if (form.state.isSubmitting) return;
  collection.editEntry(form, change);
  if (validation === 'change' && form.state.submissionAttempts)
    void form.validate('change');
};

export const clearVariantStatusErrors = (
  form: ProductVariantsCreationFormApi,
  ids: string[]
) => {
  const next = updateErrors({
    current: form.getFieldMeta('productVariants')?.errorMap,
    keys: ids.map((id) => `${id}.status`),
    changedIds: ids,
  });
  if (next)
    form.setFieldMeta('productVariants', (meta) => ({
      ...meta,
      errorMap: { ...meta.errorMap, ...next },
    }));
};
