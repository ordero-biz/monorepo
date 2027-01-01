import {
  clearResolvedDuplicateCellErrors,
  createEditableCollection,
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

export const getSupplyEntryVariantId = (entry: SupplyEntryFormValues) =>
  entry.productVariant?.id;

export const clearResolvedDuplicateProductErrors = (
  form: Parameters<
    typeof clearResolvedDuplicateCellErrors<
      'supplyEntries',
      SupplyEntryFormValues
    >
  >[0]['form']
) =>
  clearResolvedDuplicateCellErrors({
    form,
    collectionName: 'supplyEntries',
    field: 'productVariant',
    getKey: getSupplyEntryVariantId,
    message: API_ERROR_MESSAGES.SUPPLY_ENTRY_DUPLICATED_IN_REQUEST,
  });
