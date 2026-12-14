'use client';

import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import { LossEntries } from './LossEntries';
import { LossInformation } from './LossInformation';
import type { LossEditorFormProps } from './types';

export const LossEditorForm = ({
  form,
  pendingIntent,
  submit,
  submitDisabled = false,
  onWarehouseChange,
  warehouseRef,
  children,
}: LossEditorFormProps) => {
  const resolver = FormConflictResolver.useContext();
  const canSubmit = !submitDisabled && !resolver?.isReadOnly;

  return (
    <form
      aria-busy={pendingIntent !== null}
      aria-label="Loss"
      className="flex flex-col gap-[var(--space-3)]"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) {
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
              if (canSubmit) return submit('complete');
            }}
            pendingIntent={pendingIntent}
          />
        )}
      </form.Subscribe>

      {children}
    </form>
  );
};
