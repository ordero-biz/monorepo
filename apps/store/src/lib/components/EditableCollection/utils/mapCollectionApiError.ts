import type { ApiError } from '@ordero/api-types';
import type { AnyFieldLikeMetaBase } from '@tanstack/react-form';
import { API_ERROR_MESSAGES } from '@/lib/constants/apiErrorCodes';
import {
  type ApiErrorCodeMapping,
  mapApiFormError,
  splitMountedFormErrors,
} from '@/lib/utils/form/error/mapApiFormError';
import type { CollectionRow } from '../types';
import {
  createEntryErrors,
  hasEntryErrors,
  isEntryErrors,
} from './collectionErrors';
import type { CollectionErrorInput } from './mapCollectionFieldErrors';

type DuplicateEntryConfig<Entry extends CollectionRow> = {
  code: string;
  field: string;
  getKey: (entry: Entry) => string | number | undefined;
  message: string;
};

type FormApiWithFieldInfo = {
  fieldInfo: Record<string, { instance?: unknown } | undefined>;
};

const mapDuplicateEntryErrors = <Entry extends CollectionRow>(
  entries: readonly Entry[],
  { field, getKey, message }: Omit<DuplicateEntryConfig<Entry>, 'code'>
) => {
  const counts = new Map<string | number, number>();
  for (const entry of entries) {
    const key = getKey(entry);
    if (key !== undefined) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  const errors = createEntryErrors();
  for (const entry of entries) {
    const key = getKey(entry);
    if (key !== undefined && (counts.get(key) ?? 0) > 1) {
      errors.cells.set(`${entry.clientId}.${field}`, message);
    }
  }

  return errors.cells.size > 0 ? errors : null;
};

export const mapCollectionApiError = <
  Name extends string,
  Entry extends CollectionRow,
>({
  error,
  formApi,
  collectionName,
  mapFieldErrors,
  submittedEntryIds,
  currentEntries,
  codeMap,
  duplicateEntry,
  fallbackMessage,
}: {
  error: ApiError;
  formApi: FormApiWithFieldInfo;
  collectionName: Name;
  mapFieldErrors: (
    input: CollectionErrorInput<Entry>
  ) => Record<string, unknown>;
  submittedEntryIds: readonly string[];
  currentEntries: readonly Entry[];
  codeMap?: Partial<Record<string, ApiErrorCodeMapping>>;
  duplicateEntry?: DuplicateEntryConfig<Entry>;
  fallbackMessage: string;
}) => {
  if (duplicateEntry && error.code === duplicateEntry.code) {
    const duplicateErrors = mapDuplicateEntryErrors(
      currentEntries,
      duplicateEntry
    );

    return duplicateErrors
      ? { fields: { [collectionName]: duplicateErrors }, formError: undefined }
      : { fields: {}, formError: duplicateEntry.message };
  }

  const mapped = mapApiFormError(error, { codeMap });
  const mappedFields = mapFieldErrors({
    fieldErrors: mapped.fieldErrors as Record<string, string> | undefined,
    submittedEntryIds,
    currentEntries,
  });
  const { [collectionName]: collectionErrors, ...headerErrors } = mappedFields;

  const hasRawFieldErrors = Boolean(
    mapped.fieldErrors && Object.keys(mapped.fieldErrors).length > 0
  );
  const hasMappedErrors =
    Object.keys(headerErrors).length > 0 || Boolean(collectionErrors);
  const initialFormError =
    mapped.formError ||
    (hasRawFieldErrors && !hasMappedErrors
      ? API_ERROR_MESSAGES.VALIDATION_ERROR
      : undefined);

  const mountedHeaders = splitMountedFormErrors(formApi, {
    ...(Object.keys(headerErrors).length > 0
      ? { fieldErrors: headerErrors as Record<string, string> }
      : {}),
    formError: initialFormError,
  });

  const fields = {
    ...(mountedHeaders.fieldErrors ?? {}),
    ...(collectionErrors ? { [collectionName]: collectionErrors } : {}),
  };

  return {
    fields,
    formError:
      mountedHeaders.formError ||
      (Object.keys(fields).length === 0
        ? error.message || fallbackMessage
        : undefined),
  };
};

type DuplicateCleanupForm<Name extends string, Entry extends CollectionRow> = {
  state: { values: Record<Name, Entry[]> };
  getFieldMeta: (name: Name) => AnyFieldLikeMetaBase | undefined;
  setFieldMeta: (
    name: Name,
    update: (previous: AnyFieldLikeMetaBase) => AnyFieldLikeMetaBase
  ) => void;
};

export const clearResolvedDuplicateCellErrors = <
  Name extends string,
  Entry extends CollectionRow,
>({
  form,
  collectionName,
  field,
  getKey,
  message,
}: {
  form: DuplicateCleanupForm<Name, Entry>;
  collectionName: Name;
  field: string;
  getKey: (entry: Entry) => string | number | undefined;
  message: string;
}) => {
  const onSubmit = form.getFieldMeta(collectionName)?.errorMap?.onSubmit;
  if (!isEntryErrors(onSubmit) || onSubmit.cells.size === 0) return;

  const entries = form.state.values[collectionName];
  const counts = new Map<string | number, number>();
  for (const entry of entries) {
    const key = getKey(entry);
    if (key !== undefined) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }

  const entriesByClientId = new Map(
    entries.map((entry) => [entry.clientId, entry])
  );
  const fieldSuffix = `.${field}`;
  let changed = false;
  const nextOnSubmit = createEntryErrors(onSubmit);

  for (const [cellKey, cellMessage] of onSubmit.cells) {
    if (cellMessage !== message || !cellKey.endsWith(fieldSuffix)) {
      continue;
    }
    const clientId = cellKey.slice(0, -fieldSuffix.length);
    const entry = entriesByClientId.get(clientId);
    const key = entry ? getKey(entry) : undefined;
    if (key === undefined || (counts.get(key) ?? 0) <= 1) {
      nextOnSubmit.cells.delete(cellKey);
      changed = true;
    }
  }

  if (!changed) return;

  form.setFieldMeta(collectionName, (previous) => ({
    ...previous,
    errorMap: {
      ...previous.errorMap,
      onSubmit: hasEntryErrors(nextOnSubmit) ? nextOnSubmit : undefined,
    },
  }));
};
