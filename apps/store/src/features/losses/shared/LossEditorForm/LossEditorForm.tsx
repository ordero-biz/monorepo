'use client';

import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import { LossEntries } from './LossEntries';
import { LossInformation } from './LossInformation';
import type { LossEditorFormProps } from './types';

export const LossEditorForm = ({
  form,
  pendingIntent,
  submit,
  onWarehouseChange,
  warehouseRef,
  children,
}: LossEditorFormProps) => {
  const resolver = FormConflictResolver.useContext();
  const submitDisabled = resolver?.isReadOnly ?? false;

  return (
    <form
      aria-busy={pendingIntent !== null}
      aria-label="Loss"
      className="flex flex-col gap-[var(--space-3)]"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!submitDisabled) {
          return submit('draft');
        }
      }}
    >
      <LossInformation
        disabled={pendingIntent !== null}
        form={form}
        onWarehouseChange={onWarehouseChange}
        warehouseRef={warehouseRef}
      />

      <form.Subscribe selector={(state) => state.values.lossEntries}>
        {(entries) => (
          <LossEntries
            disabled={pendingIntent !== null}
            entries={entries}
            form={form}
            onComplete={() => {
              if (!submitDisabled) return submit('complete');
            }}
            onSaveDraft={() => {
              if (!submitDisabled) return submit('draft');
            }}
            pendingIntent={pendingIntent}
          />
        )}
      </form.Subscribe>

      {children}
    </form>
  );
};
