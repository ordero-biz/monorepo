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
import { LossActions } from './LossActions';
import type { LossEntriesProps, LossEntryFormValues } from './types';
import {
  createEmptyLossEntry,
  getLossEntriesCount,
  hasOnlyBlankLossEntry,
  isBlankLossEntry,
} from './utils/entries';

const getRowId = (entry: LossEntryFormValues) => entry.clientId;

const getRowCheckboxAriaLabel = (entry: LossEntryFormValues) =>
  `Select ${entry.stockItem?.productVariant.name || 'loss entry'}`;

export const LossEntries = ({
  disabled,
  entries,
  form,
  onSaveDraft,
  onComplete,
  pendingIntent,
}: LossEntriesProps) => {
  const lastEntry = entries.at(-1);
  const { clearSelection, selectedRows, selection } = useDataTableSelection({
    data: entries,
    getRowCheckboxAriaLabel,
    getRowId,
    selectAllCheckboxAriaLabel: 'Select all loss entries',
  });

  const {
    addRowButtonRef: addProductButtonRef,
    appendRowAndScroll,
    deleteRow: deleteEntry,
    deleteRows,
  } = useEditableTableRows({
    rowsCount: entries.length,
    getRows: () => form.state.values.lossEntries,
    isSubmitting: () => form.state.isSubmitting,
    pushRow: (entry) => form.pushFieldValue('lossEntries', entry),
    removeRow: (index) => form.removeFieldValue('lossEntries', index),
    createEmptyRow: createEmptyLossEntry,
    hasOnlyBlankRow: hasOnlyBlankLossEntry,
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
    (entry) => !isBlankLossEntry(entry)
  ).length;

  return (
    <>
      <div className="flex flex-col gap-[var(--space-2)]">
        <div className="flex items-center gap-[var(--space-1)]">
          <Typography variant="h6">Loss products</Typography>
          <Chip color="inherit" size="s" variant="soft">
            {entriesCount.toLocaleString('en-US')}
          </Chip>
        </div>
        <DataTable
          ariaLabel="Loss entries"
          columns={columns}
          data={entries}
          emptyMessage="No products in this loss."
          footer={
            <div className="flex w-full flex-col">
              <form.Subscribe selector={(state) => state.isSubmitting}>
                {(isSubmitting) => (
                  <Button
                    disabled={
                      disabled ||
                      isSubmitting ||
                      Boolean(lastEntry && !lastEntry.stockItem)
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

      <LossActions
        count={getLossEntriesCount(form.state.values)}
        deleteDisabled={disabled || hasOnlyBlankLossEntry(entries)}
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
