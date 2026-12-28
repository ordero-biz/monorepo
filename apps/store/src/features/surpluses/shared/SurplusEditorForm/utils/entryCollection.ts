import { createEditableCollection } from '@/lib/components/EditableCollection';
import type { SurplusEntriesProps, SurplusEntryFormValues } from '../types';
import {
  type SurplusEntryValidatedField,
  validateSurplusEntryField,
} from '../validations';
import { isBlankSurplusEntry } from './entries';

type Form = SurplusEntriesProps['form'];
export const selectErrors = (state: Form['state']) =>
  state.fieldMeta.surplusEntries?.errorMap;
export const {
  editEntry,
  removeEntries,
  validateEntries,
  mapFieldErrors: mapSurplusFieldErrors,
} = createEditableCollection<
  Form,
  SurplusEntryFormValues,
  SurplusEntryValidatedField
>({
  name: 'surplusEntries',
  fields: {
    productVariant: 'validate',
    unitOfMeasurement: 'validate',
    quantity: 'validate',
    unitCost: 'validate',
    comment: 'editOnly',
  },
  mapField: (field) =>
    field.replace(/^(productVariant|unitOfMeasurement)Id$/, '$1'),
  isBlank: isBlankSurplusEntry,
  validate: validateSurplusEntryField,
  mapHeader: (path) => (path === 'warehouseId' ? 'warehouse' : path),
  readEntries: (form) => form.state.values.surplusEntries,
  writeEntries: (form, entries) =>
    form.setFieldValue('surplusEntries', entries, { dontValidate: true }),
  readErrors: (form) => form.getFieldMeta('surplusEntries')?.errorMap,
  writeErrors: (form, errorMap) =>
    form.setFieldMeta('surplusEntries', (prev) => ({
      ...prev,
      errorMap: { ...prev.errorMap, ...errorMap },
    })),
});
