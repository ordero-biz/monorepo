'use client';

import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import { SurplusEntries } from './SurplusEntries';
import { SurplusInformation } from './SurplusInformation';
import type { SurplusEditorFormProps } from './types';

export const SurplusEditorForm = ({
  form,
  pendingIntent,
  submit,
}: SurplusEditorFormProps) => {
  const resolver = FormConflictResolver.useContext();
  const submitDisabled = resolver?.isReadOnly ?? false;

  return (
    <form
      aria-busy={pendingIntent !== null}
      aria-label="Surplus"
      className="flex flex-col gap-[var(--space-3)]"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!submitDisabled) {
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
              if (!submitDisabled) return submit('complete');
            }}
            onSaveDraft={() => {
              if (!submitDisabled) return submit('draft');
            }}
            pendingIntent={pendingIntent}
          />
        )}
      </form.Subscribe>
    </form>
  );
};
