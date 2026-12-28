import { createEntryCollection } from '@/features/product-entries/entryCollection';
import type { SupplyEntriesProps, SupplyEntryFormValues } from '../types';
import { validateSupplyEntryField } from '../validations';
import { isBlankSupplyEntry } from './entries';

type Form = SupplyEntriesProps['form'];
export const selectErrors = (state: Form['state']) =>
  state.fieldMeta.supplyEntries?.errorMap;
export const {
  editEntry,
  removeEntries,
  validateEntries,
  mapFieldErrors: mapSupplyFieldErrors,
} = createEntryCollection<Form, SupplyEntryFormValues, 'unitPrice'>({
  name: 'supplyEntries',
  priceField: 'unitPrice',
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
