import {
  clearResolvedDuplicateCellErrors,
  createEditableCollection,
} from '@/lib/components/EditableCollection';
import { API_ERROR_MESSAGES } from '@/lib/constants/apiErrorCodes';
import type { SurplusEntryFormValues } from '../types';
import { validateSurplusEntryField } from '../validations';
import { isBlankSurplusEntry } from './entries';

export const {
  selectErrors,
  editEntry,
  removeEntries,
  validateEntries,
  mapFieldErrors: mapSurplusFieldErrors,
} = createEditableCollection({
  name: 'surplusEntries',
  fields: {
    productVariant: 'validate',
    quantity: 'validate',
    unitCost: 'validate',
    comment: 'editOnly',
  },
  mapField: (field) => field.replace(/^productVariantId$/, 'productVariant'),
  isBlank: isBlankSurplusEntry,
  validate: validateSurplusEntryField,
  mapHeader: (path) => (path === 'warehouseId' ? 'warehouse' : path),
});

export const getSurplusEntryVariantId = (entry: SurplusEntryFormValues) =>
  entry.productVariant?.id;

export const clearResolvedDuplicateProductErrors = (
  form: Parameters<
    typeof clearResolvedDuplicateCellErrors<
      'surplusEntries',
      SurplusEntryFormValues
    >
  >[0]['form']
) =>
  clearResolvedDuplicateCellErrors({
    form,
    collectionName: 'surplusEntries',
    field: 'productVariant',
    getKey: getSurplusEntryVariantId,
    message: API_ERROR_MESSAGES.INVENTORY_SURPLUS_ENTRY_DUPLICATED_IN_REQUEST,
  });
