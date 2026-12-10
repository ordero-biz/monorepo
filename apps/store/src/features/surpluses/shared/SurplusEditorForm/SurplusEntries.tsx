'use client';

import {
  Button,
  Chip,
  DataTable,
  Typography,
  useDataTableSelection,
} from '@ordero/ui';
import { useMemo } from 'react';
import { useEditableTableRows } from '@/lib/hooks/useEditableTableRows';
import { getColumns } from './columns';
import { SurplusActions } from './SurplusActions';
import type { SurplusEntriesProps, SurplusEntryFormValues } from './types';
import {
  createEmptySurplusEntry,
  getSurplusTotal,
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
  const lastEntry = entries.at(-1);
  const { clearSelection, selectedRows, selection } = useDataTableSelection({
    data: entries,
    getRowCheckboxAriaLabel,
    getRowId,
    selectAllCheckboxAriaLabel: 'Select all surplus entries',
  });

  const {
    addRowButtonRef: addProductButtonRef,
    appendRowAndScroll,
    deleteRow: deleteEntry,
    deleteRows,
  } = useEditableTableRows({
    rowsCount: entries.length,
    getRows: () => form.state.values.surplusEntries,
    isSubmitting: () => form.state.isSubmitting,
    pushRow: (entry) => form.pushFieldValue('surplusEntries', entry),
    removeRow: (index) => form.removeFieldValue('surplusEntries', index),
    createEmptyRow: createEmptySurplusEntry,
    hasOnlyBlankRow: hasOnlyBlankSurplusEntry,
    clearSelection,
  });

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
                    onClick={appendRowAndScroll}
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
        {...getSurplusTotal(form.state.values)}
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
