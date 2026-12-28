'use client';

import {
  Button,
  Chip,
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
import { SurplusActions } from './SurplusActions';
import type { SurplusEntriesProps } from './types';
import {
  createEmptySurplusEntry,
  getSurplusTotal,
  hasOnlyBlankSurplusEntry,
  isBlankSurplusEntry,
} from './utils/entries';
import {
  editEntry,
  removeEntries,
  selectErrors,
  validateEntries,
} from './utils/entryCollection';

const getRowId = (entry: ProductRow) => entry.clientId;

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
  const { bodyRef, pinRow, rowVirtualization } =
    useProductRowVirtualization(entries);
  const entriesCount = useSelector(
    form.store,
    (state) =>
      state.values.surplusEntries.filter((entry) => !isBlankSurplusEntry(entry))
        .length
  );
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
    pushRow: (entry) =>
      form.pushFieldValue('surplusEntries', entry, { dontValidate: true }),
    removeRows: (ids) => removeEntries({ form, ids, blurredFields }),
    createEmptyRow: createEmptySurplusEntry,
    hasOnlyBlankRow: hasOnlyBlankSurplusEntry,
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
  const errorSummary = (
    <EntryErrorSummary
      pinRow={pinRow}
      bodyRef={bodyRef}
      store={form.store}
      selectErrors={selectErrors}
      entries={entries}
      disabled={disabled}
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
            onDeleteSelected={() =>
              deleteRows(new Set(selectedRows.map(getRowId)))
            }
            pendingIntent={pendingIntent}
            selectedCount={selectedRows.length}
          />
        )}
      </form.Subscribe>
    </>
  );
};
