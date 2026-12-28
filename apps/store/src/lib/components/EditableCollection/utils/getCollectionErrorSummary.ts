import type { CollectionRow, ErrorChannels } from '../types';
import { isEntryErrors } from './collectionErrors';

type Notice = { rowNumber?: number; message: string };

export const getCollectionErrorSummary = ({
  entries,
  onChange,
  onSubmit,
}: ErrorChannels & { entries: readonly CollectionRow[] }) => {
  const invalidIds = new Set<string>();
  for (const errors of [onChange, onSubmit]) {
    if (!isEntryErrors(errors)) continue;
    for (const key of errors.cells.keys()) {
      invalidIds.add(key.slice(0, key.lastIndexOf('.')));
    }
  }

  const server = isEntryErrors(onSubmit) ? onSubmit : undefined;
  const notices: Notice[] = Array.from(
    new Set(server?.collection),
    (message) => ({ message })
  );
  let count = 0;
  let firstIndex = -1;
  for (let index = 0; index < entries.length; index++) {
    if (count === invalidIds.size && !server?.rows.size) break;
    const id = entries[index].clientId;
    if (invalidIds.has(id)) {
      if (count === 0) firstIndex = index;
      count++;
    }
    const messages = server?.rows.get(id);
    if (messages) {
      for (const message of new Set(messages)) {
        notices.push({ rowNumber: index + 1, message });
      }
    }
  }
  return {
    count,
    first: entries[firstIndex]?.clientId,
    rowNumber: firstIndex + 1,
    notices,
  };
};
