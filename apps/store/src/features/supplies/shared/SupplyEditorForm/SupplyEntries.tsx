'use client';

import {
  Button,
  DataTable,
  Typography,
  useDataTableSelection,
} from '@ordero/ui';
import { useStore } from '@tanstack/react-form';
import { useMemo, useState } from 'react';
import { useEditableTableRows } from '@/lib/hooks/useEditableTableRows';
import { getColumns } from './columns';
import { EntryErrorSummary } from './EntryErrorSummary';
import { removeEntries, validateEntries } from './entryCollection';
import { SupplyActions } from './SupplyActions';
import type { SupplyEntriesProps, SupplyTableRow } from './types';
import { useSupplyRowWindow, virtualRowThreshold } from './useSupplyRowWindow';
import {
  createEmptySupplyEntry,
  getSupplyTotal,
  hasOnlyBlankSupplyEntry,
} from './utils/entries';

const sameTableRows = (previous: SupplyTableRow[], next: SupplyTableRow[]) =>
  previous === next ||
  (previous.length === next.length &&
    previous.every(
      (row, index) =>
        row.clientId === next[index].clientId &&
        row.productVariant === next[index].productVariant
    ));

const getRowId = (entry: SupplyTableRow) => entry.clientId;

const getRowCheckboxAriaLabel = (entry: SupplyTableRow) =>
  `Select ${entry.productVariant?.name || 'supply entry'}`;

export const SupplyEntries = ({
  disabled,
  entryFieldMode,
  form,
  onFinalize,
  pendingIntent,
}: SupplyEntriesProps) => {
  const usesCollectionField = entryFieldMode === 'collection';
  const entries: SupplyTableRow[] = useStore(
    form.store,
    (state) => state.values.supplyEntries,
    usesCollectionField ? sameTableRows : undefined
  );
  const [showAll, setShowAll] = useState(false);
  const [blurredFields] = useState(() => new Set<string>());
  const { rowWindow, pinRow, bodyRef } = useSupplyRowWindow(entries, {
    entryFieldMode,
    showAll,
  });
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
    pushRow: (entry) =>
      form.pushFieldValue('supplyEntries', entry, {
        dontValidate: usesCollectionField,
      }),
    ...(usesCollectionField
      ? {
          removeRows: (ids: Set<string>) =>
            removeEntries(form, ids, blurredFields),
        }
      : {
          removeRow: (index: number) =>
            form.removeFieldValue('supplyEntries', index),
        }),
    createEmptyRow: createEmptySupplyEntry,
    hasOnlyBlankRow: hasOnlyBlankSupplyEntry,
    clearSelection,
  });

  const columns = useMemo(
    () =>
      getColumns({
        blurredFields: usesCollectionField ? blurredFields : undefined,
        form,
        onDeleteEntry: deleteEntry,
      }),
    [deleteEntry, form, usesCollectionField, blurredFields]
  );

  return (
    <>
      {usesCollectionField && (
        // TanStack runs change validators on submit. The collection's own
        // mutations skip that full pass and validate just the edited cell.
        <form.Field
          name="supplyEntries"
          validators={{ onChange: validateEntries }}
        >
          {() => null}
        </form.Field>
      )}
      <div className="flex flex-col gap-[var(--space-2)]">
        <div className="flex flex-wrap items-center gap-[var(--space-1)]">
          <Typography variant="h6">Supply products</Typography>
          {usesCollectionField && entries.length > virtualRowThreshold && (
            <Button
              type="button"
              size="s"
              variant="text"
              disabled={disabled}
              onClick={() => setShowAll((previous) => !previous)}
            >
              {showAll ? 'Show visible products only' : 'Show all products'}
            </Button>
          )}
          {usesCollectionField && (
            <EntryErrorSummary
              bodyRef={bodyRef}
              form={form}
              entries={entries}
              disabled={disabled}
              pinRow={pinRow}
            />
          )}
        </div>
        <DataTable
          bodyRef={bodyRef}
          ariaLabel="Supply entries"
          columns={columns}
          rowWindow={rowWindow}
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

      <form.Subscribe selector={(state) => state.values.supplyEntries}>
        {(currentEntries) => (
          <SupplyActions
            {...getSupplyTotal({ supplyEntries: currentEntries })}
            deleteDisabled={disabled || hasOnlyBlankSupplyEntry(currentEntries)}
            onClearSelection={clearSelection}
            onDeleteSelected={() =>
              deleteRows(new Set(selectedRows.map(getRowId)))
            }
            onFinalize={onFinalize}
            pendingIntent={pendingIntent}
            selectedCount={selectedRows.length}
          />
        )}
      </form.Subscribe>
    </>
  );
};
