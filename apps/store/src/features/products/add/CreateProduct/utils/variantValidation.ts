import {
  type CollectionEdit,
  type EditableKey,
  entryMessage,
} from '@/lib/components/EditableCollection';
import { REQUIRED_VARIANT_ATTRIBUTE_MESSAGE } from '../constants';
import type { ProductVariantsCreationFormApi, ReviewVariant } from '../types';
import { createDuplicateIndex } from './duplicateIndex';
import { validateVariantCell } from './validations';
import { variantCollection } from './variantCollection';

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
    variantCollection.editEntry(form, change);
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
    variantCollection.updateFormErrors(form, (setError) => {
      const validate = (
        i: number,
        key: Exclude<EditableKey<ReviewVariant>, 'description'>
      ) => {
        const message = validateVariantCell(
          { value, requireAttributeValueIds },
          indexForEdit,
          i,
          key
        );
        setError(rows[i].clientId, key, message);
      };
      if (field !== 'attributeValueIds' && field !== 'description') {
        for (const i of affected) validate(i, field);
      }
      for (const i of deferredAttributes) validate(i, 'attributeValueIds');
    });
    deferredAttributes.clear();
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
    if (!ids.length) return;
    // A selection resolves the required error immediately. Duplicates stay deferred.
    const { onChange } = variantCollection.selectFormErrors(form.state);
    const key = `${variant.clientId}.attributeValueIds`;
    if (
      entryMessage({ onChange }, key) === REQUIRED_VARIANT_ATTRIBUTE_MESSAGE
    ) {
      variantCollection.updateFormErrors(form, (setError) =>
        setError(variant.clientId, 'attributeValueIds', undefined)
      );
    }
  };
  return {
    onEdit: <K extends EditableKey<ReviewVariant>>(
      change: CollectionEdit<ReviewVariant, K>
    ) => edit(change),
    applyAttributes,
  };
};
