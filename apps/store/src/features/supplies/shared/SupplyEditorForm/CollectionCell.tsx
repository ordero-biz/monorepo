import { useSelector } from '@tanstack/react-store';
import { memo, type ReactNode } from 'react';
import { type EntryKey, editEntry, entryMessage } from './entryCollection';
import type { SupplyEntriesProps, SupplyEntryFormValues } from './types';

type CellProps = {
  form: SupplyEntriesProps['form'];
  index: number;
  clientId: string;
  blurredFields: SupplyEntriesProps['blurredFields'];
};

type EntryControlProps<K extends EntryKey> = {
  index: number;
  name: string;
  disabled: boolean;
  errorText?: string;
  value: SupplyEntryFormValues[K];
  onBlur: () => void;
  onValueChange: (value: SupplyEntryFormValues[K]) => void;
};

export function createEntryCell<K extends EntryKey>(
  field: K,
  render: (props: EntryControlProps<K>) => ReactNode
) {
  return memo(function CollectionCell({
    form,
    index,
    clientId,
    blurredFields,
  }: CellProps) {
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
      onValueChange: (next) => editEntry(form, clientId, index, field, next),
    });
  });
}
