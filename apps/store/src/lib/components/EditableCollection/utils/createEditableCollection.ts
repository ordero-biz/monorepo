import type {
  CollectionEdit,
  CollectionRow,
  EditableKey,
  ErrorChannels,
} from '../types';
import type { CollectionBlurStore } from './collectionBlur';
import {
  createEntryErrors,
  hasEntryErrors,
  updateErrors,
} from './collectionErrors';

// Bind the editor’s own typed TanStack field and validators once. No per-cell fields are registered.
export const createEditableCollection = <
  Form extends { state: { isSubmitting: boolean } },
  Entry extends CollectionRow,
  Field extends EditableKey<Entry>,
>({
  name,
  fields,
  mapField,
  validate,
  isBlank,
  mapHeader,
  readEntries,
  writeEntries,
  readErrors,
  writeErrors,
}: {
  name: string;
  fields: {
    [Key in EditableKey<Entry>]: Key extends Field ? 'validate' : 'editOnly';
  };
  mapField: (field: string) => string;
  validate: (args: { value: Entry; field: Field }) => string | undefined;
  isBlank: (entry: Entry) => boolean;
  mapHeader: (path: string) => string;
  readEntries: (form: Form) => Entry[];
  writeEntries: (form: Form, entries: Entry[]) => void;
  readErrors: (form: Form) => ErrorChannels | undefined;
  writeErrors: (form: Form, errors: ErrorChannels) => void;
}) => {
  const patchErrors = ({
    form,
    ...change
  }: Omit<Parameters<typeof updateErrors>[0], 'current'> & { form: Form }) => {
    const next = updateErrors({ current: readErrors(form), ...change });
    if (next) writeErrors(form, next);
  };
  const entryPath = /^(?:\[(\d+)\]|\.(\d+))(?:\.(.+))?$/;
  // All editable keys participate in error mapping and cleanup, even without a client validator.
  const editableFields = Object.keys(fields) as EditableKey<Entry>[];
  const isValidated = (key: EditableKey<Entry>): key is Field =>
    fields[key] === 'validate';
  const validatedFields = editableFields.filter(isValidated);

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
    const headers: Record<string, string> = {};
    const errors = createEntryErrors();
    const currentIds = new Set(currentEntries.map((entry) => entry.clientId));

    for (const [path, message] of Object.entries(fieldErrors ?? {})) {
      if (path === name) {
        errors.collection.push(message);
        continue;
      }
      const match = path.startsWith(name)
        ? entryPath.exec(path.slice(name.length))
        : null;
      if (!match) {
        headers[mapHeader(path)] = message;
        continue;
      }
      const clientId = submittedEntryIds[Number(match[1] ?? match[2])];
      if (!currentIds.has(clientId)) continue;
      const field = match[3] && mapField(match[3]);
      if (field && Object.hasOwn(fields, field)) {
        errors.cells.set(`${clientId}.${field}`, message);
      } else {
        const messages = errors.rows.get(clientId) ?? [];
        messages.push(message);
        errors.rows.set(clientId, messages);
      }
    }
    return hasEntryErrors(errors) ? { ...headers, [name]: errors } : headers;
  };

  const rowKeys = (id: string) =>
    editableFields.map((field) => `${id}.${field}`);

  const removeEntries = ({
    form,
    ids,
    blurredFields,
  }: {
    form: Form;
    ids: Set<string>;
    blurredFields: CollectionBlurStore;
  }) => {
    writeEntries(
      form,
      readEntries(form).filter((entry) => !ids.has(entry.clientId))
    );
    const keys = Array.from(ids).flatMap(rowKeys);
    blurredFields.actions.forget(keys);
    patchErrors({ form, keys, changedIds: [...ids] });
  };

  const editEntry = <K extends EditableKey<Entry>>(
    form: Form,
    { clientId, index, field, value }: CollectionEdit<Entry, K>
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
    const message = isValidated(field)
      ? validate({ value: entry, field })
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
