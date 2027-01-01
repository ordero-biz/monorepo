import {
  type CollectionEdit,
  createEditableCollection,
  createEntryErrors,
  type EditableKey,
  hasEntryErrors,
  isEntryErrors,
  updateErrors,
} from '@/lib/components/EditableCollection';
import { REQUIRED_VARIANT_ATTRIBUTE_MESSAGE } from '../constants';
import type {
  CreateProductVariantValues,
  ProductVariantsCreationFormApi,
  ReviewVariant,
} from '../types';
import { createDuplicateIndex } from './duplicateIndex';
import { validateVariantCell } from './validations';

// Review order is immutable. An attribute edit can change the combination,
// so the identity comes from the original generation slot, never its values.
export const toReviewVariants = (
  variants: CreateProductVariantValues[]
): ReviewVariant[] =>
  variants.map((variant, index) => ({ ...variant, clientId: String(index) }));

// Product-specific rules need peer values and the product status.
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

// These are the form validator's errors, even when an edit only recomputes
// a few cells. TanStack preserves field-owned errors on a valid form pass.
const setVariantClientErrors = (
  form: ProductVariantsCreationFormApi,
  errors: ReturnType<typeof createEntryErrors>
) => {
  const onDynamic = hasEntryErrors(errors) ? errors : undefined;
  form.setFieldMeta('productVariants', (meta) => ({
    ...meta,
    errorMap: { ...meta.errorMap, onDynamic },
    errorSourceMap: {
      ...meta.errorSourceMap,
      onDynamic: onDynamic ? 'form' : undefined,
    },
  }));
};

// This state belongs to the mounted review, independent of virtual row lifetimes.
export const createVariantEditor = (
  form: ProductVariantsCreationFormApi,
  requireAttributeValueIds: boolean
) => {
  let indexedRows = form.state.values.productVariants;
  let duplicates: ReturnType<typeof createDuplicateIndex> | undefined;
  const deferredAttributes = new Set<number>();
  let lastAttempt = 0;

  const edit = <Key extends EditableKey<ReviewVariant>>(
    change: CollectionEdit<ReviewVariant, Key>,
    defer = false
  ) => {
    const { field, index, clientId } = change;
    const before = form.state.values.productVariants;
    if (form.state.isSubmitting || before[index]?.clientId !== clientId) return;
    collection.editEntry(form, change);
    const value = form.state.values;
    const rows = value.productVariants;
    const attempts = form.state.submissionAttempts;
    if (lastAttempt !== attempts) {
      // Submission already checked every deferred attribute.
      deferredAttributes.clear();
      lastAttempt = attempts;
    }
    if (!attempts) {
      duplicates = undefined;
      indexedRows = rows;
      return;
    }

    // Rebuild after a bulk replacement (for example, changing the product to Draft).
    if (!duplicates || indexedRows !== before)
      duplicates = createDuplicateIndex(before);
    indexedRows = rows;
    const indexForEdit = duplicates;
    const affected =
      field === 'sku' || field === 'barcode' || field === 'attributeValueIds'
        ? duplicates.move(field, index, before[index], rows[index])
        : [index];
    if (field === 'attributeValueIds') {
      for (const i of affected) deferredAttributes.add(i);
      if (defer) return;
    }
    const current = form.getFieldMeta('productVariants')?.errorMap.onDynamic;
    const errors = isEntryErrors(current) ? current : undefined;
    let next: ReturnType<typeof createEntryErrors> | undefined;
    const validate = (
      i: number,
      key: Exclude<EditableKey<ReviewVariant>, 'description'>
    ) => {
      const cell = `${rows[i].clientId}.${key}`;
      const message = validateVariantCell(
        { value, requireAttributeValueIds },
        indexForEdit,
        i,
        key
      );
      if (errors?.cells.get(cell) === message) return;
      next ??= createEntryErrors(errors);
      if (message) next.cells.set(cell, message);
      else next.cells.delete(cell);
    };
    if (field !== 'attributeValueIds' && field !== 'description') {
      for (const i of affected) validate(i, field);
    }
    for (const i of deferredAttributes) validate(i, 'attributeValueIds');
    deferredAttributes.clear();
    if (next) setVariantClientErrors(form, next);
  };

  const applyAttributes = (index: number, ids: number[]) => {
    const variant = form.state.values.productVariants[index];
    if (form.state.isSubmitting || !variant) return;
    edit(
      {
        index,
        clientId: variant.clientId,
        field: 'attributeValueIds',
        value: ids,
      },
      true
    );
    if (ids.length) clearRequiredAttributeError(form, variant.clientId);
  };
  return {
    onEdit: <K extends EditableKey<ReviewVariant>>(
      change: CollectionEdit<ReviewVariant, K>
    ) => edit(change),
    applyAttributes,
  };
};

const clearRequiredAttributeError = (
  form: ProductVariantsCreationFormApi,
  clientId: string
) => {
  const key = `${clientId}.attributeValueIds`;
  const current = form.getFieldMeta('productVariants')?.errorMap.onDynamic;
  if (
    !isEntryErrors(current) ||
    current.cells.get(key) !== REQUIRED_VARIANT_ATTRIBUTE_MESSAGE
  )
    return;
  const next = createEntryErrors(current);
  next.cells.delete(key);
  setVariantClientErrors(form, next);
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
