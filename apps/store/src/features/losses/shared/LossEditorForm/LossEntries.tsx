'use client';

import { Button, Chip, DataTable, Typography } from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
import { useMemo } from 'react';
import {
  CollectionErrorSummary,
  compareCollectionRows,
  useEditableCollectionTable,
} from '@/lib/components/EditableCollection';
import { getColumns, StockContext } from './columns';
import { LossActions } from './LossActions';
import type { LossEntriesProps, LossTableRow as ProductRow } from './types';
import {
  createEmptyLossEntry,
  getLossEntriesCount,
  getStockItemKey,
  hasOnlyBlankLossEntry,
  isBlankLossEntry,
} from './utils/entries';
import {
  editEntry,
  removeEntries,
  selectErrors,
  validateEntries,
} from './utils/entryCollection';

const virtualization = {
  threshold: 30,
  estimateRowHeight: () => 73,
};

const sameTableRows = compareCollectionRows<ProductRow>((row) => row.stockItem);

const getRowCheckboxAriaLabel = (entry: ProductRow) =>
  `Select ${entry.stockItem?.productVariant.name || 'loss entry'}`;

export const LossEntries = ({
  disabled,
  blurredFields,
  form,
  onComplete,
  pendingIntent,
}: LossEntriesProps) => {
  const entries: ProductRow[] = useSelector(
    form.store,
    (state) => state.values.lossEntries,
    { compare: sameTableRows }
  );
  const entriesCount = useSelector(
    form.store,
    (state) =>
      state.values.lossEntries.filter((entry) => !isBlankLossEntry(entry))
        .length
  );
  const warehouseId = useSelector(
    form.store,
    (state) => state.values.warehouse?.id ?? null
  );
  // Rebuild once per stock selection change, never per cell or keystroke.
  const stock = useMemo(
    () => ({
      warehouseId,
      entries,
      pickedKeys: new Set(
        entries.flatMap(({ stockItem }) =>
          stockItem ? [getStockItemKey(stockItem)] : []
        )
      ),
    }),
    [entries, warehouseId]
  );
  const lastEntry = entries.at(-1);
  const {
    bodyRef,
    rowVirtualization,
    errorRecovery,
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
    selectAllCheckboxAriaLabel: 'Select all loss entries',
    getRows: () => form.state.values.lossEntries,
    isSubmitting: () => form.state.isSubmitting,
    pushRow: (entry) =>
      form.pushFieldValue('lossEntries', entry, { dontValidate: true }),
    removeRows: (ids) => removeEntries({ form, ids, blurredFields }),
    createEmptyRow: createEmptyLossEntry,
    hasOnlyBlankRow: hasOnlyBlankLossEntry,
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
      <form.Field name="lossEntries" validators={{ onChange: validateEntries }}>
        {() => null}
      </form.Field>
      <div className="flex flex-col gap-[var(--space-2)]">
        <div className="flex items-center gap-[var(--space-1)]">
          <Typography variant="h6">Loss products</Typography>
          <Chip color="inherit" size="s" variant="soft">
            {entriesCount.toLocaleString('en-US')}
          </Chip>
        </div>
        <StockContext value={stock}>
          <DataTable
            rowVirtualization={rowVirtualization}
            bodyRef={bodyRef}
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
        </StockContext>
      </div>

      <form.Subscribe
        selector={(state) =>
          [
            getLossEntriesCount(state.values),
            hasOnlyBlankLossEntry(state.values.lossEntries),
          ] as const
        }
      >
        {([count, onlyBlank]) => (
          <LossActions
            errorSummary={errorSummary}
            count={count}
            deleteDisabled={disabled || onlyBlank}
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
