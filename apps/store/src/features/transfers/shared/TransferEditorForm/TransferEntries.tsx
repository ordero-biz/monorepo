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
import { TransferActions } from './TransferActions';
import type { TransferEntriesProps, TransferEntryFormValues } from './types';
import {
  createEmptyTransferEntry,
  hasOnlyBlankTransferEntry,
  isBlankTransferEntry,
} from './utils/entries';

const getRowId = (entry: TransferEntryFormValues) => entry.clientId;

const getRowCheckboxAriaLabel = (entry: TransferEntryFormValues) =>
  `Select ${entry.stockItem?.productVariant.name || 'transfer entry'}`;

export const TransferEntries = ({
  disabled,
  entries,
  form,
  onSaveDraft,
  onTransfer,
  pendingIntent,
}: TransferEntriesProps) => {
  const lastEntry = entries.at(-1);
  const { clearSelection, selectedRows, selection } = useDataTableSelection({
    data: entries,
    getRowCheckboxAriaLabel,
    getRowId,
    selectAllCheckboxAriaLabel: 'Select all transfer entries',
  });

  const {
    addRowButtonRef: addProductButtonRef,
    appendRowAndScroll,
    deleteRow: deleteEntry,
    deleteRows,
  } = useEditableTableRows({
    rowsCount: entries.length,
    getRows: () => form.state.values.transferEntries,
    isSubmitting: () => form.state.isSubmitting,
    pushRow: (entry) => form.pushFieldValue('transferEntries', entry),
    removeRow: (index) => form.removeFieldValue('transferEntries', index),
    createEmptyRow: createEmptyTransferEntry,
    hasOnlyBlankRow: hasOnlyBlankTransferEntry,
    clearSelection,
  });

  const columns = useMemo(
    () => getColumns({ form, onDeleteEntry: deleteEntry }),
    [deleteEntry, form]
  );
  const entriesCount = entries.filter(
    (entry) => !isBlankTransferEntry(entry)
  ).length;

  return (
    <>
      <div className="flex flex-col gap-[var(--space-2)]">
        <div className="flex items-center gap-[var(--space-1)]">
          <Typography variant="h6">Products to transfer</Typography>
          <Chip color="inherit" size="s" variant="soft">
            {entriesCount.toLocaleString('en-US')}
          </Chip>
        </div>
        <DataTable
          ariaLabel="Transfer entries"
          columns={columns}
          data={entries}
          emptyMessage="No products in this transfer."
          footer={
            <div className="flex w-full flex-col">
              <Button
                disabled={
                  disabled || Boolean(lastEntry && !lastEntry.stockItem)
                }
                onClick={appendRowAndScroll}
                ref={addProductButtonRef}
                type="button"
                variant="text"
              >
                + Add another product
              </Button>
            </div>
          }
          getRowId={getRowId}
          selection={selection}
        />
      </div>

      <TransferActions
        deleteDisabled={disabled || hasOnlyBlankTransferEntry(entries)}
        onClearSelection={clearSelection}
        onSaveDraft={onSaveDraft}
        onTransfer={onTransfer}
        pendingIntent={pendingIntent}
        onDeleteSelected={() => deleteRows(new Set(selectedRows.map(getRowId)))}
        selectedCount={selectedRows.length}
      />
    </>
  );
};
