import type { AnyFieldLikeMetaBase } from '@tanstack/react-form';
import type { CollectionEdit, CollectionRow, EditableKey } from '../types';
import type { CollectionBlurStore } from './collectionBlur';
import {
  createEntryErrors,
  hasEntryErrors,
  isEntryErrors,
  updateErrors,
} from './collectionErrors';
import {
  type CollectionErrorInput,
  mapCollectionFieldErrors,
} from './mapCollectionFieldErrors';

type CollectionForm<Name extends string, Entry> = {
  state: { isSubmitting: boolean; values: Record<Name, Entry[]> };
  setFieldValue: (
    name: Name,
    value: Entry[],
    options: { dontValidate: true }
  ) => void;
  getFieldMeta: (name: Name) => AnyFieldLikeMetaBase | undefined;
  setFieldMeta: (
    name: Name,
    update: (previous: AnyFieldLikeMetaBase) => AnyFieldLikeMetaBase
  ) => void;
};

// Bind the editor’s own typed TanStack field and validators once. No per-cell fields are registered.
export const createEditableCollection = <
  Name extends string,
  Entry extends CollectionRow,
  Field extends EditableKey<Entry>,
>({
  name,
  fields,
  revalidateOnChange,
  invalidateDependentError,
  mapField,
  validate,
  isBlank,
  mapHeader,
}: {
  name: Name;
  fields: {
    [Key in EditableKey<Entry>]: Key extends Field ? 'validate' : 'editOnly';
  };
  revalidateOnChange?: Partial<Record<EditableKey<Entry>, readonly Field[]>>;
  invalidateDependentError?: (
    previous: Entry,
    next: Entry,
    dependent: Field
  ) => boolean;
  mapField: (field: string) => string;
  validate: (args: { value: Entry; field: Field }) => string | undefined;
  isBlank: (entry: Entry) => boolean;
  mapHeader: (path: string) => string;
}) => {
  type Form = CollectionForm<Name, Entry>;
  type State = {
    fieldMeta: Partial<Record<Name, Pick<AnyFieldLikeMetaBase, 'errorMap'>>>;
  };
  type SetCellError = (
    clientId: string,
    field: EditableKey<Entry>,
    message: string | undefined
  ) => void;

  const selectErrors = (state: State) => state.fieldMeta[name]?.errorMap;

  // Form-level revalidateLogic stores client errors under onDynamic.
  const selectFormErrors = (state: State) => {
    const errors = selectErrors(state);
    return { onChange: errors?.onDynamic, onSubmit: errors?.onSubmit };
  };

  const updateFormErrors = (
    form: Form,
    update: (setError: SetCellError) => void
  ) => {
    const current = form.getFieldMeta(name)?.errorMap.onDynamic;
    const previous = isEntryErrors(current) ? current : undefined;
    let next: ReturnType<typeof createEntryErrors> | undefined;
    update((clientId, field, message) => {
      const key = `${clientId}.${field}`;
      if ((next ?? previous)?.cells.get(key) === message) return;
      next ??= createEntryErrors(previous);
      if (message === undefined) next.cells.delete(key);
      else next.cells.set(key, message);
    });
    if (!next) return;
    const onDynamic = hasEntryErrors(next) ? next : undefined;
    // A valid form pass only clears errors owned by the form validator.
    form.setFieldMeta(name, (meta) => ({
      ...meta,
      errorMap: { ...meta?.errorMap, onDynamic },
      errorSourceMap: {
        ...meta?.errorSourceMap,
        onDynamic: onDynamic ? 'form' : undefined,
      },
    }));
  };

  const readEntries = (form: Form) => form.state.values[name];
  const writeEntries = (form: Form, entries: Entry[]) =>
    form.setFieldValue(name, entries, { dontValidate: true });

  const patchErrors = ({
    form,
    ...change
  }: Omit<Parameters<typeof updateErrors>[0], 'current'> & { form: Form }) => {
    const next = updateErrors({
      current: form.getFieldMeta(name)?.errorMap,
      ...change,
    });
    if (next) {
      form.setFieldMeta(name, (prev) => ({
        ...prev,
        errorMap: { ...prev.errorMap, ...next },
        errorSourceMap:
          prev.errorMap.onDynamic !== undefined && next.onDynamic === undefined
            ? { ...prev.errorSourceMap, onDynamic: undefined }
            : prev.errorSourceMap,
      }));
    }
  };

  // Bulk edits clear the same onChange and onSubmit errors as individual edits.
  const clearFieldErrors = (
    form: Form,
    field: EditableKey<Entry>,
    ids: string[]
  ) =>
    patchErrors({
      form,
      keys: ids.map((id) => `${id}.${field}`),
      changedIds: ids,
    });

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

  const mapFieldErrors = (input: CollectionErrorInput<Entry>) =>
    mapCollectionFieldErrors({ ...input, name, fields, mapField, mapHeader });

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
    blurredFields.actions.forget(keys, ids);
    patchErrors({ form, keys, changedIds: [...ids], removeRows: true });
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
    // Keep server errors unless the feature identifies a change of subject.
    for (const dependent of revalidateOnChange?.[field] ?? []) {
      patchErrors({
        form,
        keys: [`${clientId}.${dependent}`],
        changedIds: [],
        message: validate({ value: entry, field: dependent }),
        clientOnly: !invalidateDependentError?.(
          entries[index],
          entry,
          dependent
        ),
      });
    }
  };

  return {
    selectErrors,
    selectFormErrors,
    updateFormErrors,
    clearFieldErrors,
    validateEntries,
    mapFieldErrors,
    removeEntries,
    editEntry,
  };
};
