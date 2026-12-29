import { createEditableCollection } from '@/lib/components/EditableCollection';
import type { LossEntriesProps, LossEntryFormValues } from '../types';
import {
  type LossEntryValidatedField,
  validateLossEntryField,
} from '../validations';
import { getStockItemKey, isBlankLossEntry } from './entries';

type Form = LossEntriesProps['form'];
export const selectErrors = (state: Form['state']) =>
  state.fieldMeta.lossEntries?.errorMap;
export const {
  editEntry,
  removeEntries,
  validateEntries,
  mapFieldErrors: mapLossFieldErrors,
} = createEditableCollection<
  Form,
  LossEntryFormValues,
  LossEntryValidatedField
>({
  name: 'lossEntries',
  fields: {
    stockItem: 'validate',
    quantity: 'validate',
    comment: 'editOnly',
  },
  revalidateOnChange: { stockItem: ['quantity'] },
  // A quantity rejection applies to one product and unit, independent of its label or stock snapshot.
  invalidateDependentError: (previous, next, field) =>
    field === 'quantity' &&
    (previous.stockItem && getStockItemKey(previous.stockItem)) !==
      (next.stockItem && getStockItemKey(next.stockItem)),
  mapField: (field) =>
    field.replace(/^(productVariant|unitOfMeasurement)Id$/, 'stockItem'),
  isBlank: isBlankLossEntry,
  validate: validateLossEntryField,
  mapHeader: (path) => (path === 'warehouseId' ? 'warehouse' : path),
  readEntries: (form) => form.state.values.lossEntries,
  writeEntries: (form, entries) =>
    form.setFieldValue('lossEntries', entries, { dontValidate: true }),
  readErrors: (form) => form.getFieldMeta('lossEntries')?.errorMap,
  writeErrors: (form, errorMap) =>
    form.setFieldMeta('lossEntries', (prev) => ({
      ...prev,
      errorMap: { ...prev.errorMap, ...errorMap },
    })),
});
