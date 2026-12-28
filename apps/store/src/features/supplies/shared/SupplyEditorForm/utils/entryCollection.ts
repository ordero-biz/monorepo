import { createEditableCollection } from '@/lib/components/EditableCollection';
import type { SupplyEntriesProps, SupplyEntryFormValues } from '../types';
import {
  type SupplyEntryValidatedField,
  validateSupplyEntryField,
} from '../validations';
import { isBlankSupplyEntry } from './entries';

type Form = SupplyEntriesProps['form'];
export const selectErrors = (state: Form['state']) =>
  state.fieldMeta.supplyEntries?.errorMap;
export const {
  editEntry,
  removeEntries,
  validateEntries,
  mapFieldErrors: mapSupplyFieldErrors,
} = createEditableCollection<
  Form,
  SupplyEntryFormValues,
  SupplyEntryValidatedField
>({
  name: 'supplyEntries',
  fields: {
    productVariant: 'validate',
    unitOfMeasurement: 'validate',
    quantity: 'validate',
    unitPrice: 'validate',
    comment: 'editOnly',
  },
  mapField: (field) =>
    field.replace(/^(productVariant|unitOfMeasurement)Id$/, '$1'),
  isBlank: isBlankSupplyEntry,
  validate: validateSupplyEntryField,
  mapHeader: (path) => path.replace(/^(supplier|warehouse)Id$/, '$1'),
  readEntries: (form) => form.state.values.supplyEntries,
  writeEntries: (form, entries) =>
    form.setFieldValue('supplyEntries', entries, { dontValidate: true }),
  readErrors: (form) => form.getFieldMeta('supplyEntries')?.errorMap,
  writeErrors: (form, errorMap) =>
    form.setFieldMeta('supplyEntries', (prev) => ({
      ...prev,
      errorMap: { ...prev.errorMap, ...errorMap },
    })),
});
