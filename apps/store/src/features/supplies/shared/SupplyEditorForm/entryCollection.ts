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
type EntryErrors = {
  cells: Map<string, string>;
  rows: Map<string, string[]>;
  collection: string[];
};

const createEntryErrors = (previous?: EntryErrors): EntryErrors => ({
  cells: new Map(previous?.cells),
  rows: new Map(previous?.rows),
  collection: previous?.collection.slice() ?? [],
});

export const isEntryErrors = (value: unknown): value is EntryErrors =>
  typeof value === 'object' &&
  value !== null &&
  'cells' in value &&
  value.cells instanceof Map &&
  'rows' in value &&
  value.rows instanceof Map &&
  'collection' in value &&
  Array.isArray(value.collection);

const hasEntryErrors = ({ cells, rows, collection }: EntryErrors) =>
  cells.size > 0 || rows.size > 0 || collection.length > 0;

const editableFields = new Set<string>([...validatedFields, 'comment']);

export const validateEntries = ({
  value,
}: {
  value: SupplyEntryFormValues[];
}) => {
  const errors = createEntryErrors();
  for (const entry of value) {
    if (isBlankSupplyEntry(entry)) continue;
    for (const field of validatedFields) {
      const message = validateSupplyEntryField({ value: entry, field });
      if (message) errors.cells.set(`${entry.clientId}.${field}`, message);
    }
  }
  return hasEntryErrors(errors) ? errors : undefined;
};

export const groupEntryErrors = (
  fields: Record<string, string>,
  entries: SupplyEntryFormValues[]
) => {
  const errors = createEntryErrors();
  for (const [path, message] of Object.entries(fields)) {
    if (path === 'supplyEntries') {
      errors.collection.push(message);
      continue;
    }
    const match = /^supplyEntries\[(\d+)\](?:\.(.+))?$/.exec(path);
    if (!match) continue;
    const entry = entries[Number(match[1])];
    if (!entry) continue;
    const field = match[2];
    if (editableFields.has(field)) {
      errors.cells.set(`${entry.clientId}.${field}`, message);
    } else {
      const messages = errors.rows.get(entry.clientId) ?? [];
      errors.rows.set(entry.clientId, [...messages, message]);
    }
  }
  return hasEntryErrors(errors) ? { ...fields, supplyEntries: errors } : fields;
};

type ErrorChannels = { onChange?: unknown; onSubmit?: unknown };

export const entryMessage = (
  channels: ErrorChannels | undefined,
  key: string
) => {
  const { onChange, onSubmit } = channels ?? {};
  return (
    (isEntryErrors(onSubmit) ? onSubmit.cells.get(key) : undefined) ??
    (isEntryErrors(onChange) ? onChange.cells.get(key) : undefined)
  );
};

// An edit invalidates that field and notices about the edited row. Copy a map
// lazily so a valid edit in a large invalid collection is cheap.
const updateErrors = (
  form: Form,
  keys: string[],
  changedIds: string[],
  message?: string
) => {
  const current = form.getFieldMeta('supplyEntries')?.errorMap;
  if (!current) return;
  const next = { ...current };
  let changed = false;
  for (const cause of ['onChange', 'onSubmit'] as const) {
    const previous = current[cause];
    const errors = isEntryErrors(previous) ? previous : undefined;
    const value = cause === 'onChange' ? message : undefined;
    if (
      !keys.some((key) => errors?.cells.get(key) !== value) &&
      !changedIds.some((id) => errors?.rows.has(id))
    )
      continue;
    const copy = createEntryErrors(errors);
    for (const key of keys) {
      if (value) copy.cells.set(key, value);
      else copy.cells.delete(key);
    }
    for (const id of changedIds) copy.rows.delete(id);
    next[cause] = hasEntryErrors(copy) ? copy : undefined;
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
  blurred: SupplyEntriesProps['blurredFields']
) => {
  form.setFieldValue(
    'supplyEntries',
    (entries) => entries.filter((entry) => !ids.has(entry.clientId)),
    { dontValidate: true }
  );
  const keys = Array.from(ids).flatMap(rowKeys);
  blurred.actions.forget(keys);
  updateErrors(form, keys, [...ids]);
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
    updateErrors(form, rowKeys(clientId), [clientId]);
    return;
  }
  const message =
    field === 'comment'
      ? undefined
      : validateSupplyEntryField({ value: entry, field });
  updateErrors(form, [`${clientId}.${field}`], [clientId], message);
};
