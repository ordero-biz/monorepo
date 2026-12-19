import type { SupplyEntriesProps, SupplyEntryFormValues } from './types';
import { isBlankSupplyEntry } from './utils/entries';
import {
  type SupplyEntryValidatedField,
  validateSupplyEntryField,
} from './validations';

type Form = SupplyEntriesProps['form'];
export type EntryKey = SupplyEntryValidatedField | 'comment';
export const validatedFields = [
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

type ErrorChannels = { onChange?: unknown; onSubmit?: unknown };

export const entryMessage = (
  channels: ErrorChannels | undefined,
  key: string
) => {
  const { onChange, onSubmit } = channels ?? {};
  return (
    (onSubmit instanceof EntryErrors ? onSubmit.get(key) : undefined) ??
    (onChange instanceof EntryErrors ? onChange.get(key) : undefined)
  );
};

// Each edit invalidates only the corresponding server message. Copy a map
// lazily so a valid edit in a large invalid collection is cheap.
const updateErrors = (form: Form, keys: string[], message?: string) => {
  const current = form.getFieldMeta('supplyEntries')?.errorMap;
  if (!current) return;
  const next = { ...current };
  let changed = false;
  for (const cause of ['onChange', 'onSubmit'] as const) {
    const previous = current[cause];
    const errors = previous instanceof EntryErrors ? previous : undefined;
    const value = cause === 'onChange' ? message : undefined;
    if (!keys.some((key) => errors?.get(key) !== value)) continue;
    const copy = new EntryErrors(errors);
    for (const key of keys) {
      if (value) copy.set(key, value);
      else copy.delete(key);
    }
    next[cause] = copy.size ? copy : undefined;
    changed = true;
  }
  if (changed)
    form.setFieldMeta('supplyEntries', (prev) => ({ ...prev, errorMap: next }));
};

const rowKeys = (id: string) =>
  [...validatedFields, 'comment'].map((field) => `${id}.${field}`);

export const removeEntries = (
  form: Form,
  ids: Set<string>,
  blurred: Set<string>
) => {
  form.setFieldValue(
    'supplyEntries',
    (entries) => entries.filter((entry) => !ids.has(entry.clientId)),
    { dontValidate: true }
  );
  const keys = Array.from(ids).flatMap(rowKeys);
  for (const key of keys) blurred.delete(key);
  updateErrors(form, keys);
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
  if (isBlankSupplyEntry(entry)) {
    updateErrors(form, rowKeys(clientId));
    return;
  }
  const message =
    field === 'comment'
      ? undefined
      : validateSupplyEntryField({ value: entry, field });
  updateErrors(form, [`${clientId}.${field}`], message);
};
