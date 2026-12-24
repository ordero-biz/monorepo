'use client';

import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import { SupplyEntries } from './SupplyEntries';
import { SupplyInformation } from './SupplyInformation';
import type { SupplyEditorFormProps } from './types';

export const SupplyEditorForm = ({
  form,
  isolateEntryEdits = false,
  pendingIntent,
  submit,
}: SupplyEditorFormProps) => {
  const resolver = FormConflictResolver.useContext();
  const submitDisabled = resolver?.isReadOnly ?? false;

  return (
    <form
      aria-busy={pendingIntent !== null}
      aria-label="Supply"
      className="flex flex-col gap-[var(--space-3)]"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!submitDisabled) {
          return submit('draft');
        }
      }}
    >
      <SupplyInformation disabled={pendingIntent !== null} form={form} />

      <SupplyEntries
        disabled={pendingIntent !== null}
        isolateEntryEdits={isolateEntryEdits}
        form={form}
        onFinalize={() => {
          if (!submitDisabled) return submit('finalize');
        }}
        pendingIntent={pendingIntent}
      />
    </form>
  );
};
