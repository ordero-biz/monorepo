'use client';

import {
  Button,
  DataTable,
  Typography,
  useDataTableSelection,
} from '@ordero/ui';
import { useMemo } from 'react';
import { useEditableTableRows } from '@/lib/hooks/useEditableTableRows';
import { getColumns } from './columns';
import { SupplyActions } from './SupplyActions';
import type { SupplyEntriesProps, SupplyEntryFormValues } from './types';
import {
  createEmptySupplyEntry,
  getSupplyTotal,
  hasOnlyBlankSupplyEntry,
} from './utils/entries';

const getRowId = (entry: SupplyEntryFormValues) => entry.clientId;

const getRowCheckboxAriaLabel = (entry: SupplyEntryFormValues) =>
  `Select ${entry.productVariant?.name || 'supply entry'}`;

export const SupplyEntries = ({
  disabled,
  entries,
  form,
  onSaveDraft,
  onFinalize,
  pendingIntent,
}: SupplyEntriesProps) => {
  const lastEntry = entries.at(-1);
  const { clearSelection, selectedRows, selection } = useDataTableSelection({
    data: entries,
    getRowCheckboxAriaLabel,
    getRowId,
    selectAllCheckboxAriaLabel: 'Select all supply entries',
  });

  const {
    addRowButtonRef: addProductButtonRef,
    appendRowAndScroll,
    deleteRow: deleteEntry,
    deleteRows,
  } = useEditableTableRows({
    rowsCount: entries.length,
    getRows: () => form.state.values.supplyEntries,
    isSubmitting: () => form.state.isSubmitting,
    pushRow: (entry) => form.pushFieldValue('supplyEntries', entry),
    removeRow: (index) => form.removeFieldValue('supplyEntries', index),
    createEmptyRow: createEmptySupplyEntry,
    hasOnlyBlankRow: hasOnlyBlankSupplyEntry,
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

  return (
    <>
      <div className="flex flex-col gap-[var(--space-2)]">
        <Typography variant="h6">Supply products</Typography>
        <DataTable
          ariaLabel="Supply entries"
          columns={columns}
          data={entries}
          emptyMessage="No products in this supply."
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

      <SupplyActions
        {...getSupplyTotal(form.state.values)}
        deleteDisabled={disabled || hasOnlyBlankSupplyEntry(entries)}
        onClearSelection={clearSelection}
        onDeleteSelected={() => deleteRows(new Set(selectedRows.map(getRowId)))}
        onFinalize={onFinalize}
        onSaveDraft={onSaveDraft}
        pendingIntent={pendingIntent}
        selectedCount={selectedRows.length}
      />
    </>
  );
};
