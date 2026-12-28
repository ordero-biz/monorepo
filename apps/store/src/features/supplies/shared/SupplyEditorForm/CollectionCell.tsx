import { useSelector } from '@tanstack/react-store';
import { memo, type ReactNode } from 'react';
import type { CollectionCellProps, EntryControlProps, EntryKey } from './types';
import { editEntry, entryMessage } from './utils/entryCollection';

export const createEntryCell = <K extends EntryKey>(
  field: K,
  render: (props: EntryControlProps<K>) => ReactNode
) => {
  const CollectionCell = ({
    form,
    index,
    clientId,
    blurredFields,
  }: CollectionCellProps) => {
    const key = `${clientId}.${field}`;
    const blurred = useSelector(blurredFields, (keys) => keys.has(key));
    const value = useSelector(
      form.store,
      (state) => state.values.supplyEntries[index]?.[field]
    );
    const disabled = useSelector(form.store, (state) => state.isSubmitting);
    const errorText = useSelector(form.store, (state) => {
      if (!blurred && !state.submissionAttempts) return undefined;
      return entryMessage(state.fieldMeta.supplyEntries?.errorMap, key);
    });
    return render({
      index,
      name: `supplyEntries[${index}].${field}`,
      value,
      disabled,
      errorText,
      onBlur: () => blurredFields.actions.mark(key),
      onValueChange: (next) =>
        editEntry({ form, clientId, index, field, value: next }),
    });
  };
  return memo(CollectionCell);
};
