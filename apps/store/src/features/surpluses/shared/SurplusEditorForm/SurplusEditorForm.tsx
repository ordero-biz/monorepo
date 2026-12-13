'use client';

import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import { SurplusEntries } from './SurplusEntries';
import { SurplusInformation } from './SurplusInformation';
import type { SurplusEditorFormProps } from './types';

export const SurplusEditorForm = ({
  form,
  pendingIntent,
  submit,
  submitDisabled = false,
}: SurplusEditorFormProps) => {
  const resolver = FormConflictResolver.useContext();
  const canSubmit = !submitDisabled && !resolver?.isReadOnly;

  return (
    <form
      aria-busy={pendingIntent !== null}
      aria-label="Surplus"
      className="flex flex-col gap-[var(--space-3)]"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) {
          return submit('draft');
        }
      }}
    >
      <SurplusInformation disabled={pendingIntent !== null} form={form} />

      <form.Subscribe selector={(state) => state.values.surplusEntries}>
        {(entries) => (
          <SurplusEntries
            disabled={pendingIntent !== null}
            entries={entries}
            form={form}
            onComplete={() => {
              if (canSubmit) return submit('complete');
            }}
            onSaveDraft={() => {
              if (canSubmit) return submit('draft');
            }}
            pendingIntent={pendingIntent}
          />
        )}
      </form.Subscribe>
    </form>
  );
};
