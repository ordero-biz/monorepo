import type { EntryBlurStore } from './entryBlur';
import type {
  EditableKey,
  EntryEdit,
  EntryField,
  ErrorChannels,
  PriceKey,
  ProductEntry,
} from './types';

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
  current,
  keys,
  changedIds,
  message,
}: {
  current: ErrorChannels | undefined;
  keys: string[];
  changedIds: string[];
  message?: string;
}) => {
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
  return changed ? next : undefined;
};

// Bind the editor’s own typed TanStack field and validators once. No per-cell fields are registered.
export const createEntryCollection = <
  Form extends { state: { isSubmitting: boolean } },
  Entry extends ProductEntry & Record<Price, number | undefined>,
  Price extends PriceKey,
>({
  name,
  priceField,
  validate,
  isBlank,
  mapHeader,
  readEntries,
  writeEntries,
  readErrors,
  writeErrors,
}: {
  name: 'supplyEntries' | 'surplusEntries';
  priceField: Price;
  validate: (args: {
    value: Entry;
    field: EntryField<Price>;
  }) => string | undefined;
  isBlank: (entry: Entry) => boolean;
  mapHeader: (path: string) => string;
  readEntries: (form: Form) => Entry[];
  writeEntries: (form: Form, entries: Entry[]) => void;
  readErrors: (form: Form) => ErrorChannels | undefined;
  writeErrors: (form: Form, errors: ErrorChannels) => void;
}) => {
  const validatedFields = [
    'productVariant',
    'unitOfMeasurement',
    'quantity',
    priceField,
  ] as const;
  const patchErrors = ({
    form,
    ...change
  }: Omit<Parameters<typeof updateErrors>[0], 'current'> & { form: Form }) => {
    const next = updateErrors({ current: readErrors(form), ...change });
    if (next) writeErrors(form, next);
  };
  const entryPath = new RegExp(
    String.raw`^${name}(?:\[(\d+)\]|\.(\d+))(?:\.(.+))?$`
  );
  const editableFields = new Set<string>([...validatedFields, 'comment']);

  const validateEntries = ({ value }: { value: Entry[] }) => {
    const errors = createEntryErrors();
    for (const entry of value) {
      if (isBlank(entry)) continue;
      for (const field of validatedFields) {
        const message = validate({ value: entry, field });
        if (message) errors.cells.set(`${entry.clientId}.${field}`, message);
      }
    }
    return hasEntryErrors(errors) ? errors : undefined;
  };

  const mapFieldErrors = ({
    fieldErrors,
    submittedEntryIds,
    currentEntries,
  }: {
    fieldErrors?: Record<string, string>;
    submittedEntryIds: readonly string[];
    currentEntries: readonly Entry[];
  }) => {
    const fields: Record<string, string> = {};
    const errors = createEntryErrors();
    const currentIds = new Set(currentEntries.map((entry) => entry.clientId));

    for (const [path, message] of Object.entries(fieldErrors ?? {})) {
      if (path === name) {
        errors.collection.push(message);
        continue;
      }
      const match = entryPath.exec(path);
      if (!match) {
        fields[mapHeader(path)] = message;
        continue;
      }
      const clientId = submittedEntryIds[Number(match[1] ?? match[2])];
      if (!currentIds.has(clientId)) continue;
      const field = match[3]?.replace(
        /^(productVariant|unitOfMeasurement)Id$/,
        '$1'
      );
      if (editableFields.has(field)) {
        errors.cells.set(`${clientId}.${field}`, message);
      } else {
        const messages = errors.rows.get(clientId) ?? [];
        messages.push(message);
        errors.rows.set(clientId, messages);
      }
    }
    return hasEntryErrors(errors) ? { ...fields, [name]: errors } : fields;
  };

  const rowKeys = (id: string) =>
    [...validatedFields, 'comment'].map((field) => `${id}.${field}`);

  const removeEntries = ({
    form,
    ids,
    blurredFields,
  }: {
    form: Form;
    ids: Set<string>;
    blurredFields: EntryBlurStore;
  }) => {
    writeEntries(
      form,
      readEntries(form).filter((entry) => !ids.has(entry.clientId))
    );
    const keys = Array.from(ids).flatMap(rowKeys);
    blurredFields.actions.forget(keys);
    patchErrors({ form, keys, changedIds: [...ids] });
  };

  const editEntry = <K extends EditableKey<Price>>(
    form: Form,
    { clientId, index, field, value }: EntryEdit<K>
  ) => {
    if (form.state.isSubmitting) return;
    const entries = readEntries(form);
    // A late control callback must never edit the row that replaced it.
    if (entries[index]?.clientId !== clientId) return;
    const entry = { ...entries[index], [field]: value };
    const next = entries.slice();
    next[index] = entry;
    writeEntries(form, next);
    if (isBlank(entry)) {
      patchErrors({ form, keys: rowKeys(clientId), changedIds: [clientId] });
      return;
    }
    const validated = validatedFields.find((key) => key === field);
    const message = validated
      ? validate({ value: entry, field: validated })
      : undefined;
    patchErrors({
      form,
      keys: [`${clientId}.${field}`],
      changedIds: [clientId],
      message,
    });
  };

  return { validateEntries, mapFieldErrors, removeEntries, editEntry };
};
