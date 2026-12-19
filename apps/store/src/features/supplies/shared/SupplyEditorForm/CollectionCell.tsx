import { useStore } from '@tanstack/react-form';
import { memo, type ReactNode, useReducer } from 'react';
import { type EntryKey, editEntry, entryMessage } from './entryCollection';
import type { SupplyEntriesProps, SupplyEntryFormValues } from './types';

type CellProps = {
  form: SupplyEntriesProps['form'];
  index: number;
  clientId: string;
  blurredFields: Set<string>;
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
    // Blur changes no form value. Refresh only this cell on its first blur.
    const [, refreshBlur] = useReducer((count: number) => count + 1, 0);
    const value = useStore(
      form.store,
      (state) => state.values.supplyEntries[index]?.[field]
    );
    const disabled = useStore(form.store, (state) => state.isSubmitting);
    const errorText = useStore(form.store, (state) => {
      if (!blurredFields.has(key) && !state.submissionAttempts)
        return undefined;
      return entryMessage(state.fieldMeta.supplyEntries?.errorMap, key);
    });
    return render({
      index,
      name: `supplyEntries[${index}].${field}`,
      value,
      disabled,
      errorText,
      onBlur: () => {
        if (blurredFields.has(key)) return;
        blurredFields.add(key);
        refreshBlur();
      },
      onValueChange: (next) => editEntry(form, clientId, index, field, next),
    });
  });
}
