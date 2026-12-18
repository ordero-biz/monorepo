import type { SupplyEntriesProps, SupplyEntryFormValues } from './types';
import { isBlankSupplyEntry } from './utils/entries';
import {
  type SupplyEntryValidatedField,
  validateSupplyEntryField,
} from './validations';

type Form = SupplyEntriesProps['form'];
export type EntryKey = SupplyEntryValidatedField | 'comment';
const validatedFields = [
  'productVariant',
  'unitOfMeasurement',
  'quantity',
  'unitPrice',
] as const;

// Keep errors on the single registered field. A row's position can change
// without invalidating errors or moving them to a different product.
export class EntryErrors extends Map<string, string> {}

export const validateEntries = ({
  value,
}: {
  value: SupplyEntryFormValues[];
}) => {
  const errors = new EntryErrors();
  for (const entry of value) {
    if (isBlankSupplyEntry(entry)) continue;
    for (const field of validatedFields) {
      const message = validateSupplyEntryField({ value: entry, field });
      if (message) errors.set(`${entry.clientId}.${field}`, message);
    }
  }
  return errors.size ? errors : undefined;
};

export const groupEntryErrors = (
  fields: Record<string, string>,
  entries: SupplyEntryFormValues[]
) => {
  const errors = new EntryErrors();
  for (const [path, message] of Object.entries(fields)) {
    const match = /^supplyEntries\[(\d+)\]\.(.+)$/.exec(path);
    if (!match) continue;
    const entry = entries[Number(match[1])];
    if (entry) errors.set(`${entry.clientId}.${match[2]}`, message);
  }
  return errors.size ? { ...fields, supplyEntries: errors } : fields;
};

const updateErrors = (form: Form, update: (errors: EntryErrors) => void) => {
  const current = form.getFieldMeta('supplyEntries')?.errorMap.onSubmit;
  const errors = new EntryErrors(
    current instanceof EntryErrors ? current : undefined
  );
  update(errors);
  if (!errors.size && !current) return;
  form.setFieldMeta('supplyEntries', (prev) => ({
    ...prev,
    errorMap: { ...prev.errorMap, onSubmit: errors.size ? errors : undefined },
  }));
};

export const removeEntries = (form: Form, ids: Set<string>) => {
  form.setFieldValue(
    'supplyEntries',
    (entries) => entries.filter((entry) => !ids.has(entry.clientId)),
    { dontValidate: true }
  );
  updateErrors(form, (errors) => {
    for (const key of errors.keys()) {
      if (ids.has(key.slice(0, key.lastIndexOf('.')))) errors.delete(key);
    }
  });
};

export const editEntry = <K extends EntryKey>(
  form: Form,
  clientId: string,
  index: number,
  field: K,
  value: SupplyEntryFormValues[K]
) => {
  if (form.state.isSubmitting) return;
  const entries = form.state.values.supplyEntries;
  // A late control callback must never edit the row that replaced it.
  if (entries[index]?.clientId !== clientId) return;
  const entry = { ...entries[index], [field]: value };
  const next = entries.slice();
  next[index] = entry;
  form.setFieldValue('supplyEntries', next, { dontValidate: true });
  updateErrors(form, (errors) => {
    if (isBlankSupplyEntry(entry)) {
      for (const name of [...validatedFields, 'comment'])
        errors.delete(`${entry.clientId}.${name}`);
      return;
    }
    const key = `${entry.clientId}.${field}`;
    const message =
      field === 'comment'
        ? undefined
        : validateSupplyEntryField({ value: entry, field });
    if (message) errors.set(key, message);
    else errors.delete(key);
  });
};
