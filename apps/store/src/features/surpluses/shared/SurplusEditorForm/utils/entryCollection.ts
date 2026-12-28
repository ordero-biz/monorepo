import { createEntryCollection } from '@/features/product-entries/entryCollection';
import type { SurplusEntriesProps, SurplusEntryFormValues } from '../types';
import { validateSurplusEntryField } from '../validations';
import { isBlankSurplusEntry } from './entries';

type Form = SurplusEntriesProps['form'];
export const selectErrors = (state: Form['state']) =>
  state.fieldMeta.surplusEntries?.errorMap;
export const {
  editEntry,
  removeEntries,
  validateEntries,
  mapFieldErrors: mapSurplusFieldErrors,
} = createEntryCollection<Form, SurplusEntryFormValues, 'unitCost'>({
  name: 'surplusEntries',
  priceField: 'unitCost',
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
