import type { ErrorChannels } from '../types';

// Keep errors on the single registered field. A row's position can change
// without invalidating errors or moving them to a different row.
type EntryErrors = {
  cells: Map<string, string>;
  rows: Map<string, string[]>;
  collection: string[];
};

export const createEntryErrors = (previous?: EntryErrors): EntryErrors => ({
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

export const hasEntryErrors = ({ cells, rows, collection }: EntryErrors) =>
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
export const updateErrors = ({
  current = {},
  keys,
  changedIds,
  clientOnly = false,
  removeRows = false,
  message,
}: {
  current: (ErrorChannels & { onDynamic?: unknown }) | undefined;
  keys: string[];
  changedIds: string[];
  clientOnly?: boolean;
  removeRows?: boolean;
  message?: string;
}) => {
  const next = { ...current };
  let changed = false;
  // Ordinary edits can defer form validation. Only deletion invalidates every channel.
  const causes = removeRows
    ? (['onChange', 'onSubmit', 'onDynamic'] as const)
    : (['onChange', 'onSubmit'] as const);
  for (const cause of causes) {
    if (clientOnly && cause === 'onSubmit') continue;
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
