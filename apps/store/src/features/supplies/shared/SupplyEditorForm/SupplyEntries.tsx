'use client';

import {
  Button,
  DataTable,
  Typography,
  useDataTableSelection,
} from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
import { useMemo } from 'react';
import {
  EntryErrorSummary,
  type ProductRow,
  sameTableRows,
  useProductRowVirtualization,
} from '@/features/product-entries';
import { useEditableTableRows } from '@/lib/hooks/useEditableTableRows';
import { getColumns } from './columns';

import { SupplyActions } from './SupplyActions';
import type { SupplyEntriesProps } from './types';
import {
  createEmptySupplyEntry,
  getSupplyTotal,
  hasOnlyBlankSupplyEntry,
} from './utils/entries';
import {
  editEntry,
  removeEntries,
  selectErrors,
  validateEntries,
} from './utils/entryCollection';

const getRowId = (entry: ProductRow) => entry.clientId;

const getRowCheckboxAriaLabel = (entry: ProductRow) =>
  `Select ${entry.productVariant?.name || 'supply entry'}`;

export const SupplyEntries = ({
  disabled,
  blurredFields,
  form,
  onFinalize,
  pendingIntent,
}: SupplyEntriesProps) => {
  const entries: ProductRow[] = useSelector(
    form.store,
    (state) => state.values.supplyEntries,
    { compare: sameTableRows }
  );
  const { rowVirtualization, pinRow, bodyRef } =
    useProductRowVirtualization(entries);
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
        dontValidate: true,
      }),
    removeRows: (ids) => removeEntries({ form, ids, blurredFields }),
    createEmptyRow: createEmptySupplyEntry,
    hasOnlyBlankRow: hasOnlyBlankSupplyEntry,
    clearSelection,
  });

  const columns = useMemo(
    () =>
      getColumns({
        store: form.store,
        blurredFields,
        onEdit: (change) => editEntry(form, change),
        onDeleteEntry: deleteEntry,
      }),
    [deleteEntry, form, blurredFields]
  );

  // Keep the summary outside the totals subscription so typing doesn't rerender it.
  const errorSummary = (
    <EntryErrorSummary
      bodyRef={bodyRef}
      store={form.store}
      selectErrors={selectErrors}
      entries={entries}
      disabled={disabled}
      pinRow={pinRow}
    />
  );

  return (
    <>
      {/* Validate every row on submit. Individual edits validate just one cell. */}
      <form.Field
        name="supplyEntries"
        validators={{ onChange: validateEntries }}
      >
        {() => null}
      </form.Field>
      <div className="flex flex-col gap-[var(--space-2)]">
        <Typography variant="h6">Supply products</Typography>
        <DataTable
          bodyRef={bodyRef}
          ariaLabel="Supply entries"
          columns={columns}
          rowVirtualization={rowVirtualization}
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
            errorSummary={errorSummary}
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
