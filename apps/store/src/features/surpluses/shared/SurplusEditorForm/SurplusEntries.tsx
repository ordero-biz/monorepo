'use client';

import { Button, Chip, DataTable, Typography } from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
import { useMemo } from 'react';
import {
  CollectionErrorSummary,
  compareCollectionRows,
  useEditableCollectionTable,
} from '@/lib/components/EditableCollection';
import { getColumns } from './columns';
import { SurplusActions } from './SurplusActions';
import type {
  SurplusTableRow as ProductRow,
  SurplusEntriesProps,
} from './types';
import {
  createEmptySurplusEntry,
  getSurplusTotal,
  hasOnlyBlankSurplusEntry,
  isBlankSurplusEntry,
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
  `Select ${entry.productVariant?.name || 'surplus entry'}`;

export const SurplusEntries = ({
  disabled,
  blurredFields,
  form,
  onComplete,
  pendingIntent,
}: SurplusEntriesProps) => {
  const entries: ProductRow[] = useSelector(
    form.store,
    (state) => state.values.surplusEntries,
    { compare: sameTableRows }
  );
  const entriesCount = useSelector(
    form.store,
    (state) =>
      state.values.surplusEntries.filter((entry) => !isBlankSurplusEntry(entry))
        .length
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
    selectAllCheckboxAriaLabel: 'Select all surplus entries',
    getRows: () => form.state.values.surplusEntries,
    isSubmitting: () => form.state.isSubmitting,
    pushRow: (entry) =>
      form.pushFieldValue('surplusEntries', entry, { dontValidate: true }),
    removeRows: (ids) => {
      removeEntries({ form, ids, blurredFields });
      clearResolvedDuplicateProductErrors(form);
    },
    createEmptyRow: createEmptySurplusEntry,
    hasOnlyBlankRow: hasOnlyBlankSurplusEntry,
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
      <form.Field
        name="surplusEntries"
        validators={{ onChange: validateEntries }}
      >
        {() => null}
      </form.Field>
      <div className="flex flex-col gap-[var(--space-2)]">
        <div className="flex items-center gap-[var(--space-1)]">
          <Typography variant="h6">Surplus products</Typography>
          <Chip color="inherit" size="s" variant="soft">
            {entriesCount.toLocaleString('en-US')}
          </Chip>
        </div>
        <DataTable
          rowVirtualization={rowVirtualization}
          bodyRef={bodyRef}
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

      <form.Subscribe selector={(state) => state.values.surplusEntries}>
        {(surplusEntries) => (
          <SurplusActions
            errorSummary={errorSummary}
            {...getSurplusTotal({ surplusEntries })}
            deleteDisabled={
              disabled || hasOnlyBlankSurplusEntry(surplusEntries)
            }
            onClearSelection={clearSelection}
            onComplete={onComplete}
            onDeleteSelected={deleteSelectedRows}
            pendingIntent={pendingIntent}
            selectedCount={selectedCount}
          />
        )}
      </form.Subscribe>
    </>
  );
};
