import {
  type CollectionEdit,
  createEditableCollection,
  type EditableKey,
  isEntryErrors,
  updateErrors,
} from '@/lib/components/EditableCollection';
import { REQUIRED_VARIANT_ATTRIBUTE_MESSAGE } from '../constants';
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
    unitOfMeasurement: 'editOnly',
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
  change: CollectionEdit<ReviewVariant, Key>
) => {
  if (form.state.isSubmitting) return;
  collection.editEntry(form, change);
  if (form.state.submissionAttempts) void form.validate('change');
};

export const applyVariantAttributes = (
  form: ProductVariantsCreationFormApi,
  index: number,
  value: ReviewVariant['attributeValueIds']
) => {
  const variant = form.state.values.productVariants[index];
  if (form.state.isSubmitting || !variant) return;
  const { clientId } = variant;
  collection.editEntry(form, {
    clientId,
    index,
    field: 'attributeValueIds',
    value,
  });

  // Apply defers cross-row validation. Only the required error is known to be resolved.
  if (!value.length) return;
  const key = `${clientId}.attributeValueIds`;
  const current = form.getFieldMeta('productVariants')?.errorMap.onDynamic;
  if (
    !isEntryErrors(current) ||
    current.cells.get(key) !== REQUIRED_VARIANT_ATTRIBUTE_MESSAGE
  )
    return;
  const next = updateErrors({
    current: { onChange: current },
    keys: [key],
    changedIds: [],
  });
  if (next)
    form.setFieldMeta('productVariants', (meta) => ({
      ...meta,
      errorMap: { ...meta.errorMap, onDynamic: next.onChange },
    }));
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
