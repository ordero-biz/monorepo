import type { CollectionRow } from '../types';
import { createEntryErrors, hasEntryErrors } from './collectionErrors';

const entryPath = /^(?:\[(\d+)\]|\.(\d+))(?:\.(.+))?$/;

export type CollectionErrorInput<Entry extends CollectionRow = CollectionRow> =
  {
    fieldErrors?: Partial<Record<string, string>>;
    submittedEntryIds: readonly string[];
    currentEntries: readonly Entry[];
  };

export const mapCollectionFieldErrors = ({
  name,
  fields,
  mapField,
  mapHeader,
  fieldErrors,
  submittedEntryIds,
  currentEntries,
}: CollectionErrorInput & {
  name: string;
  fields: Readonly<Record<string, 'validate' | 'editOnly'>>;
  mapField: (field: string) => string;
  mapHeader: (path: string) => string;
}) => {
  const headers: Record<string, string> = {};
  const errors = createEntryErrors();
  const currentIds = new Set(currentEntries.map((entry) => entry.clientId));

  for (const [path, message] of Object.entries(fieldErrors ?? {})) {
    if (message === undefined) continue;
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
