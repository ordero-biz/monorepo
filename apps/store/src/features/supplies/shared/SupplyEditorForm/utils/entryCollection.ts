import type {
  EntryKey,
  SupplyEntriesProps,
  SupplyEntryFormValues,
} from '../types';
import { validateSupplyEntryField } from '../validations';
import { isBlankSupplyEntry } from './entries';

type Form = SupplyEntriesProps['form'];
const validatedFields = ['productVariant', 'quantity', 'unitPrice'] as const;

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

export const mapSupplyFieldErrors = ({
  fieldErrors,
  submittedEntryIds,
  currentEntries,
}: {
  fieldErrors?: Record<string, string>;
  submittedEntryIds: readonly string[];
  currentEntries: readonly SupplyEntryFormValues[];
}) => {
  const fields: Record<string, string> = {};
  const errors = createEntryErrors();
  const currentIds = new Set(currentEntries.map((entry) => entry.clientId));

  for (const [path, message] of Object.entries(fieldErrors ?? {})) {
    if (path === 'supplyEntries') {
      errors.collection.push(message);
      continue;
    }
    const match = /^supplyEntries(?:\[(\d+)\]|\.(\d+))(?:\.(.+))?$/.exec(path);
    if (!match) {
      fields[path.replace(/^(supplier|warehouse)Id$/, '$1')] = message;
      continue;
    }
    const clientId = submittedEntryIds[Number(match[1] ?? match[2])];
    if (!currentIds.has(clientId)) continue;
    const field = match[3]?.replace(/^productVariantId$/, 'productVariant');
    if (editableFields.has(field)) {
      errors.cells.set(`${clientId}.${field}`, message);
    } else {
      const messages = errors.rows.get(clientId) ?? [];
      messages.push(message);
      errors.rows.set(clientId, messages);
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
const updateErrors = ({
  form,
  keys,
  changedIds,
  message,
}: {
  form: Form;
  keys: string[];
  changedIds: string[];
  message?: string;
}) => {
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

export const removeEntries = ({
  form,
  ids,
  blurredFields,
}: {
  form: Form;
  ids: Set<string>;
  blurredFields: SupplyEntriesProps['blurredFields'];
}) => {
  form.setFieldValue(
    'supplyEntries',
    (entries) => entries.filter((entry) => !ids.has(entry.clientId)),
    { dontValidate: true }
  );
  const keys = Array.from(ids).flatMap(rowKeys);
  blurredFields.actions.forget(keys);
  updateErrors({ form, keys, changedIds: [...ids] });
};

export const editEntry = <K extends EntryKey>({
  form,
  clientId,
  index,
  field,
  value,
}: {
  form: Form;
  clientId: string;
  index: number;
  field: K;
  value: SupplyEntryFormValues[K];
}) => {
  if (form.state.isSubmitting) return;
  const entries = form.state.values.supplyEntries;
  // A late control callback must never edit the row that replaced it.
  if (entries[index]?.clientId !== clientId) return;
  const entry = {
    ...entries[index],
    [field]: value,
    ...(field === 'productVariant'
      ? {
          unitOfMeasurement:
            (value as SupplyEntryFormValues['productVariant'])
              ?.unitOfMeasurement ?? null,
        }
      : {}),
  };
  const next = entries.slice();
  next[index] = entry;
  form.setFieldValue('supplyEntries', next, { dontValidate: true });
  if (isBlankSupplyEntry(entry)) {
    updateErrors({ form, keys: rowKeys(clientId), changedIds: [clientId] });
    return;
  }
  const message =
    field === 'comment'
      ? undefined
      : validateSupplyEntryField({ value: entry, field });
  updateErrors({
    form,
    keys: [`${clientId}.${field}`],
    changedIds: [clientId],
    message,
  });
};
