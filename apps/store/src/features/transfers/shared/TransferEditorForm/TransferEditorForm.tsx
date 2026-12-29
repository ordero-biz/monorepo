'use client';

import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import { TransferEntries } from './TransferEntries';
import { TransferInformation } from './TransferInformation';
import type { TransferEditorFormProps } from './types';

export const TransferEditorForm = ({
  form,
  submit,
  pendingIntent,
  estimatedValue,
  onSourceWarehouseChange,
  sourceWarehouseRef,
  created,
  updated,
  children,
}: TransferEditorFormProps) => {
  const resolver = FormConflictResolver.useContext();
  const submitDisabled = resolver?.isReadOnly ?? false;
  const disabled = pendingIntent !== null;

  return (
    <form
      aria-busy={disabled}
      aria-label="Transfer"
      className="flex flex-col gap-[var(--space-3)]"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!submitDisabled) {
          return submit('draft');
        }
      }}
    >
      <TransferInformation
        created={created}
        disabled={disabled}
        estimatedValue={estimatedValue}
        form={form}
        onSourceWarehouseChange={onSourceWarehouseChange}
        sourceWarehouseRef={sourceWarehouseRef}
        updated={updated}
      />
      <form.Subscribe selector={(state) => state.values.transferEntries}>
        {(entries) => (
          <TransferEntries
            disabled={disabled}
            entries={entries}
            form={form}
            onTransfer={() => {
              if (!submitDisabled) {
                return submit('transfer');
              }
            }}
            pendingIntent={pendingIntent}
          />
        )}
      </form.Subscribe>
      {children}
    </form>
  );
};
