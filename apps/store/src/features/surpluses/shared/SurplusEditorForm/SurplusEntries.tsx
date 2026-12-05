'use client';

import {
  Button,
  Chip,
  DataTable,
  Typography,
  useDataTableSelection,
} from '@ordero/ui';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { getColumns } from './columns';
import { SurplusActions } from './SurplusActions';
import type { SurplusEntriesProps, SurplusEntryFormValues } from './types';
import {
  createEmptySurplusEntry,
  hasOnlyBlankSurplusEntry,
  isBlankSurplusEntry,
} from './utils/entries';

const getRowId = (entry: SurplusEntryFormValues) => entry.clientId;

const getRowCheckboxAriaLabel = (entry: SurplusEntryFormValues) =>
  `Select ${entry.productVariant?.name || 'surplus entry'}`;

export const SurplusEntries = ({
  disabled,
  entries,
  form,
  onSaveDraft,
  onComplete,
  pendingIntent,
}: SurplusEntriesProps) => {
  const nextClientId = useRef(0);
  const addProductButtonRef = useRef<HTMLButtonElement>(null);
  const scrollAfterEntryCount = useRef<number | null>(null);
  const lastEntry = entries.at(-1);
  const { clearSelection, selectedRows, selection } = useDataTableSelection({
    data: entries,
    getRowCheckboxAriaLabel,
    getRowId,
    selectAllCheckboxAriaLabel: 'Select all surplus entries',
  });

  const appendEntry = useCallback(() => {
    form.pushFieldValue(
      'surplusEntries',
      createEmptySurplusEntry(`new-${nextClientId.current++}`)
    );
  }, [form]);

  const scheduleScrollAfterAppend = () => {
    scrollAfterEntryCount.current = entries.length + 1;
  };

  useEffect(() => {
    if (scrollAfterEntryCount.current !== entries.length) {
      return;
    }

    scrollAfterEntryCount.current = null;
    addProductButtonRef.current?.scrollIntoView?.({
      block: 'center',
      inline: 'nearest',
    });
  }, [entries.length]);

  const deleteRows = useCallback(
    async (clientIds: Set<string>) => {
      if (
        form.state.isSubmitting ||
        hasOnlyBlankSurplusEntry(form.state.values.surplusEntries)
      ) {
        return;
      }
      const indexes = form.state.values.surplusEntries.flatMap(
        (entry, index) => (clientIds.has(entry.clientId) ? [index] : [])
      );
      for (const index of indexes.reverse()) {
        await form.removeFieldValue('surplusEntries', index);
      }
      if (form.state.values.surplusEntries.length === 0) {
        appendEntry();
      }
      clearSelection();
    },
    [appendEntry, clearSelection, form]
  );

  const deleteEntry = useCallback(
    (clientId: string) => deleteRows(new Set([clientId])),
    [deleteRows]
  );

  const columns = useMemo(
    () =>
      getColumns({
        form,
        onDeleteEntry: deleteEntry,
      }),
    [deleteEntry, form]
  );
  const entriesCount = entries.filter(
    (entry) => !isBlankSurplusEntry(entry)
  ).length;

  return (
    <>
      <div className="flex flex-col gap-[var(--space-2)]">
        <div className="flex items-center gap-[var(--space-1)]">
          <Typography variant="h6">Surplus products</Typography>
          <Chip color="inherit" size="s" variant="soft">
            {entriesCount.toLocaleString('en-US')}
          </Chip>
        </div>
        <DataTable
          ariaLabel="Surplus entries"
          columns={columns}
          data={entries}
          emptyMessage="No products in this surplus."
          footer={
            <div className="flex w-full flex-col">
              <form.Subscribe selector={(state) => state.isSubmitting}>
                {(isSubmitting) => (
                  <Button
                    disabled={
                      disabled ||
                      isSubmitting ||
                      Boolean(lastEntry && !lastEntry.productVariant)
                    }
                    onClick={() => {
                      scheduleScrollAfterAppend();
                      appendEntry();
                    }}
                    ref={addProductButtonRef}
                    type="button"
                    variant="text"
                  >
                    + Add another product
                  </Button>
                )}
              </form.Subscribe>
            </div>
          }
          getRowId={getRowId}
          selection={selection}
        />
      </div>

      <SurplusActions
        deleteDisabled={disabled || hasOnlyBlankSurplusEntry(entries)}
        onClearSelection={clearSelection}
        onComplete={onComplete}
        onDeleteSelected={() => deleteRows(new Set(selectedRows.map(getRowId)))}
        onSaveDraft={onSaveDraft}
        pendingIntent={pendingIntent}
        selectedCount={selectedRows.length}
      />
    </>
  );
};
