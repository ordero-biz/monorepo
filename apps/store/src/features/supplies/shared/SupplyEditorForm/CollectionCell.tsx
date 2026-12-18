import { useStore } from '@tanstack/react-form';
import { memo, type ReactNode, useState } from 'react';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import { EntryErrors, type EntryKey, editEntry } from './entryCollection';
import type { SupplyEntriesProps, SupplyEntryFormValues } from './types';
import { isBlankSupplyEntry } from './utils/entries';
import { validateSupplyEntryField } from './validations';

type CellProps = {
  form: SupplyEntriesProps['form'];
  index: number;
  clientId: string;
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
  const CollectionCell = memo(function CollectionCell({
    form,
    index,
    clientId,
    blurredFields,
  }: CellProps & { blurredFields: Set<string> }) {
    const key = `${clientId}.${field}`;
    const [blurred, setBlurred] = useState(() => blurredFields.has(key));
    const value = useStore(
      form.store,
      (state) => state.values.supplyEntries[index]?.[field]
    );
    const disabled = useStore(form.store, (state) => state.isSubmitting);
    const errorText = useStore(form.store, (state) => {
      if (!blurred && !state.submissionAttempts) return undefined;
      const errors = state.fieldMeta.supplyEntries?.errorMap.onSubmit;
      return errors instanceof EntryErrors ? errors.get(key) : undefined;
    });
    return render({
      index,
      name: `supplyEntries[${index}].${field}`,
      value,
      disabled,
      errorText,
      onBlur: () => {
        blurredFields.add(key);
        setBlurred(true);
      },
      onValueChange: (next) => editEntry(form, clientId, index, field, next),
    });
  });

  return function EntryCell({
    blurredFields,
    ...props
  }: CellProps & { blurredFields?: Set<string> }) {
    if (blurredFields)
      return <CollectionCell {...props} blurredFields={blurredFields} />;
    const { form, index } = props;
    // TanStack runs these onChange validators on submit as well.
    const validate = () => {
      const entry = form.state.values.supplyEntries[index];
      return entry && field !== 'comment'
        ? validateSupplyEntryField({ value: entry, field })
        : undefined;
    };
    const listeners = {
      onChange: async () => {
        const entry = form.getFieldValue(`supplyEntries[${index}]`);
        if (!entry || !isBlankSupplyEntry(entry)) {
          return;
        }

        // Clearing the row makes it optional, including fields with existing errors.
        const fields = [
          'productVariant',
          'unitOfMeasurement',
          'quantity',
          'unitPrice',
        ] as const;
        await Promise.all(
          fields.map((field) => {
            const name = `supplyEntries[${index}].${field}` as const;
            if (form.getFieldMeta(name)?.errors.length) {
              return form.validateField(name, 'change');
            }
            return undefined;
          })
        );
      },
    };

    const name: `supplyEntries[${number}].${EntryKey}` = `supplyEntries[${index}].${field}`;
    return (
      <form.Field
        name={name}
        listeners={listeners}
        validators={field === 'comment' ? undefined : { onChange: validate }}
      >
        {(api) => (
          <FieldStatus form={form}>
            {(disabled, attempts) =>
              render({
                index,
                name,
                disabled,
                value: api.state.value as SupplyEntryFormValues[K],
                onBlur: api.handleBlur,
                onValueChange: (next) => api.handleChange(next),
                errorText: getFieldSubmitChangeErrorText(
                  api.state.meta,
                  attempts
                ),
              })
            }
          </FieldStatus>
        )}
      </form.Field>
    );
  };
}

// Use scalar subscriptions so unrelated field changes do not create a fresh
// [isSubmitting, submissionAttempts] tuple for every cell.
const FieldStatus = ({
  form,
  children,
}: {
  form: SupplyEntriesProps['form'];
  children: (disabled: boolean, submissionAttempts: number) => ReactNode;
}) => {
  const disabled = useStore(form.store, (state) => state.isSubmitting);
  const attempts = useStore(form.store, (state) => state.submissionAttempts);
  return children(disabled, attempts);
};
