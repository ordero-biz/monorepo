import type { AnyFieldLikeMetaBase } from '@tanstack/react-form';
import {
  createEditableCollection,
  createEntryErrors,
  hasEntryErrors,
  isEntryErrors,
} from '@/lib/components/EditableCollection';
import { API_ERROR_MESSAGES } from '@/lib/constants/apiErrorCodes';
import type { SupplyEntryFormValues } from '../types';
import { validateSupplyEntryField } from '../validations';
import { isBlankSupplyEntry } from './entries';

export const {
  selectErrors,
  editEntry,
  removeEntries,
  validateEntries,
  mapFieldErrors: mapSupplyFieldErrors,
} = createEditableCollection({
  name: 'supplyEntries',
  fields: {
    productVariant: 'validate',
    quantity: 'validate',
    unitPrice: 'validate',
    comment: 'editOnly',
  },
  mapField: (field) => field.replace(/^productVariantId$/, 'productVariant'),
  isBlank: isBlankSupplyEntry,
  validate: validateSupplyEntryField,
  mapHeader: (path) => path.replace(/^(supplier|warehouse)Id$/, '$1'),
});

type DuplicateErrorForm = {
  state: { values: { supplyEntries: SupplyEntryFormValues[] } };
  getFieldMeta: (name: 'supplyEntries') => AnyFieldLikeMetaBase | undefined;
  setFieldMeta: (
    name: 'supplyEntries',
    update: (previous: AnyFieldLikeMetaBase) => AnyFieldLikeMetaBase
  ) => void;
};

export const clearResolvedDuplicateProductErrors = (
  form: DuplicateErrorForm
) => {
  const errorMap = form.getFieldMeta('supplyEntries')?.errorMap;
  const onSubmit = errorMap?.onSubmit;
  if (!isEntryErrors(onSubmit) || onSubmit.cells.size === 0) return;

  const duplicateMessage =
    API_ERROR_MESSAGES.SUPPLY_ENTRY_DUPLICATED_IN_REQUEST;
  const entries = form.state.values.supplyEntries;
  const counts = new Map<number, number>();
  for (const entry of entries) {
    const variantId = entry.productVariant?.id;
    if (variantId !== undefined) {
      counts.set(variantId, (counts.get(variantId) ?? 0) + 1);
    }
  }

  const entriesByClientId = new Map(
    entries.map((entry) => [entry.clientId, entry])
  );
  let changed = false;
  const nextOnSubmit = createEntryErrors(onSubmit);

  for (const [key, message] of onSubmit.cells) {
    if (message !== duplicateMessage || !key.endsWith('.productVariant')) {
      continue;
    }
    const clientId = key.slice(0, -'.productVariant'.length);
    const variantId = entriesByClientId.get(clientId)?.productVariant?.id;
    if (variantId === undefined || (counts.get(variantId) ?? 0) <= 1) {
      nextOnSubmit.cells.delete(key);
      changed = true;
    }
  }

  if (!changed) return;

  form.setFieldMeta('supplyEntries', (previous) => ({
    ...previous,
    errorMap: {
      ...previous.errorMap,
      onSubmit: hasEntryErrors(nextOnSubmit) ? nextOnSubmit : undefined,
    },
  }));
};
