'use client';

import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import { useRestoreFocus } from '@/lib/hooks/accessibility/useRestoreFocus';
import { useWarehouseChange } from './hooks/useWarehouseChange';
import { LossEntries } from './LossEntries';
import { LossInformation } from './LossInformation';
import type { LossEditorFormProps } from './types';
import { WarehouseChangeDialog } from './WarehouseChangeDialog';

export const LossEditorForm = ({
  form,
  pendingIntent,
  submit,
}: LossEditorFormProps) => {
  const resolver = FormConflictResolver.useContext();
  const submitDisabled = resolver?.isReadOnly ?? false;
  const warehouseChange = useWarehouseChange(form);
  // The change dialog has no trigger, so return focus to the selector when it closes.
  const warehouseRef = useRestoreFocus<HTMLInputElement>(
    warehouseChange.pendingChange !== null
  );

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
        onWarehouseChange={warehouseChange.requestChange}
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

      <WarehouseChangeDialog
        onCancel={warehouseChange.cancelChange}
        onConfirm={warehouseChange.confirmChange}
        pendingChange={warehouseChange.pendingChange}
      />
    </form>
  );
};
