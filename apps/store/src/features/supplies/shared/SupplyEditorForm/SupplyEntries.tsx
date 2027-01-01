'use client';

import { Button, DataTable, Typography } from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
import { useMemo } from 'react';
import {
  CollectionErrorSummary,
  compareCollectionRows,
  useEditableCollectionTable,
} from '@/lib/components/EditableCollection';
import { getColumns } from './columns';
import { SupplyActions } from './SupplyActions';
import type { SupplyTableRow as ProductRow, SupplyEntriesProps } from './types';
import {
  createEmptySupplyEntry,
  getSupplyTotal,
  hasOnlyBlankSupplyEntry,
} from './utils/entries';
import {
  clearResolvedDuplicateProductErrors,
  editEntry,
  removeEntries,
  selectErrors,
  validateEntries,
} from './utils/entryCollection';

const sameTableRows = compareCollectionRows<ProductRow>(
  (row) => row.productVariant
);
const virtualization = {
  threshold: 30,
  estimateRowHeight: (row: ProductRow) => (row.productVariant ? 73 : 65),
};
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
  const lastEntry = entries.at(-1);
  const {
    bodyRef,
    errorRecovery,
    rowVirtualization,
    getRowId,
    clearSelection,
    selectedCount,
    selection,
    addRowButtonRef: addProductButtonRef,
    appendRowAndScroll,
    deleteRow: deleteEntry,
    deleteSelectedRows,
  } = useEditableCollectionTable({
    rows: entries,
    virtualization,
    getRowCheckboxAriaLabel,
    selectAllCheckboxAriaLabel: 'Select all supply entries',
    getRows: () => form.state.values.supplyEntries,
    isSubmitting: () => form.state.isSubmitting,
    pushRow: (entry) =>
      form.pushFieldValue('supplyEntries', entry, {
        dontValidate: true,
      }),
    removeRows: (ids) => {
      removeEntries({ form, ids, blurredFields });
      clearResolvedDuplicateProductErrors(form);
    },
    createEmptyRow: createEmptySupplyEntry,
    hasOnlyBlankRow: hasOnlyBlankSupplyEntry,
  });

  const columns = useMemo(
    () =>
      getColumns({
        store: form.store,
        blurredFields,
        onEdit: (change) => {
          editEntry(form, change);
          if (change.field === 'productVariant') {
            clearResolvedDuplicateProductErrors(form);
          }
        },
        onDeleteEntry: deleteEntry,
      }),
    [deleteEntry, form, blurredFields]
  );

  // Keep the summary outside the totals subscription so typing doesn't rerender it.
  const errorSummary = (
    <CollectionErrorSummary
      blurredFields={blurredFields}
      {...errorRecovery}
      store={form.store}
      selectErrors={selectErrors}
      disabled={disabled}
      itemLabel="Product"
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
            onDeleteSelected={deleteSelectedRows}
            onFinalize={onFinalize}
            pendingIntent={pendingIntent}
            selectedCount={selectedCount}
          />
        )}
      </form.Subscribe>
    </>
  );
};
