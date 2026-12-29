'use client';

import { Button, Chip, DataTable, Typography } from '@ordero/ui';
import { useSelector } from '@tanstack/react-store';
import { useMemo } from 'react';
import {
  CollectionErrorSummary,
  compareCollectionRows,
  useEditableCollectionTable,
} from '@/lib/components/EditableCollection';
import { getPickedStockItemKeys } from '@/lib/domain/warehouses/stockSelection';
import { getColumns, StockContext } from './columns';
import { TransferActions } from './TransferActions';
import type {
  TransferTableRow as ProductRow,
  TransferEntriesProps,
} from './types';
import {
  createEmptyTransferEntry,
  hasOnlyBlankTransferEntry,
  isBlankTransferEntry,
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
  `Select ${entry.stockItem?.productVariant.name || 'transfer entry'}`;

export const TransferEntries = ({
  disabled,
  blurredFields,
  form,
  onTransfer,
  sourceWarehouseRef,
  pendingIntent,
}: TransferEntriesProps) => {
  const entries: ProductRow[] = useSelector(
    form.store,
    (state) => state.values.transferEntries,
    { compare: sameTableRows }
  );
  const entriesCount = useSelector(
    form.store,
    (state) =>
      state.values.transferEntries.filter(
        (entry) => !isBlankTransferEntry(entry)
      ).length
  );
  const warehouseId = useSelector(
    form.store,
    (state) => state.values.sourceWarehouse?.id ?? null
  );
  // Rebuild once per stock selection change, never per cell or keystroke.
  const stock = useMemo(
    () => ({
      warehouseId,
      entries,
      pickedKeys: getPickedStockItemKeys(entries),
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
    selectAllCheckboxAriaLabel: 'Select all transfer entries',
    getRows: () => form.state.values.transferEntries,
    isSubmitting: () => form.state.isSubmitting,
    pushRow: (entry) =>
      form.pushFieldValue('transferEntries', entry, { dontValidate: true }),
    removeRows: (ids) => removeEntries({ form, ids, blurredFields }),
    createEmptyRow: createEmptyTransferEntry,
    hasOnlyBlankRow: hasOnlyBlankTransferEntry,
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
      prerequisiteRef={warehouseId === null ? sourceWarehouseRef : undefined}
      store={form.store}
      selectErrors={selectErrors}
      disabled={disabled}
      itemLabel="Product"
    />
  );
  return (
    <>
      <form.Field
        name="transferEntries"
        validators={{ onChange: validateEntries }}
      >
        {() => null}
      </form.Field>
      <div className="flex flex-col gap-[var(--space-2)]">
        <div className="flex items-center gap-[var(--space-1)]">
          <Typography variant="h6">Products to transfer</Typography>
          <Chip color="inherit" size="s" variant="soft">
            {entriesCount.toLocaleString('en-US')}
          </Chip>
        </div>
        <StockContext value={stock}>
          <DataTable
            rowVirtualization={rowVirtualization}
            bodyRef={bodyRef}
            ariaLabel="Transfer entries"
            columns={columns}
            data={entries}
            emptyMessage="No products in this transfer."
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
          hasOnlyBlankTransferEntry(state.values.transferEntries)
        }
      >
        {(onlyBlank) => (
          <TransferActions
            errorSummary={errorSummary}
            deleteDisabled={disabled || onlyBlank}
            onClearSelection={clearSelection}
            onTransfer={onTransfer}
            onDeleteSelected={deleteSelectedRows}
            pendingIntent={pendingIntent}
            selectedCount={selectedCount}
          />
        )}
      </form.Subscribe>
    </>
  );
};
