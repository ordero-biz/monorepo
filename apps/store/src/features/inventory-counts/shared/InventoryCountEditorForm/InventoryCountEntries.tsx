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
import { InventoryCountActions } from './InventoryCountActions';
import type {
  InventoryCountEntriesProps,
  InventoryCountTableRow as ProductRow,
} from './types';
import {
  createEmptyInventoryCountEntry,
  getInventoryCountEntriesCount,
  hasOnlyBlankInventoryCountEntry,
  isBlankInventoryCountEntry,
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
  `Select ${entry.stockItem?.productVariant.name || 'inventory count entry'}`;

export const InventoryCountEntries = ({
  disabled,
  blurredFields,
  form,
}: InventoryCountEntriesProps) => {
  const entries: ProductRow[] = useSelector(
    form.store,
    (state) => state.values.inventoryCountEntries,
    { compare: sameTableRows }
  );
  const entriesCount = useSelector(
    form.store,
    (state) =>
      state.values.inventoryCountEntries.filter(
        (entry) => !isBlankInventoryCountEntry(entry)
      ).length
  );
  const warehouseId = useSelector(
    form.store,
    (state) => state.values.warehouse?.id ?? null
  );
  // Rebuild once per stock selection change, never per cell or keystroke.
  const stock = useMemo(
    () => ({
      warehouseId,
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
    selectAllCheckboxAriaLabel: 'Select all inventory count entries',
    getRows: () => form.state.values.inventoryCountEntries,
    isSubmitting: () => form.state.isSubmitting,
    pushRow: (entry) =>
      form.pushFieldValue('inventoryCountEntries', entry, {
        dontValidate: true,
      }),
    removeRows: (ids) => removeEntries({ form, ids, blurredFields }),
    createEmptyRow: createEmptyInventoryCountEntry,
    hasOnlyBlankRow: hasOnlyBlankInventoryCountEntry,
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
      <form.Field
        name="inventoryCountEntries"
        validators={{ onChange: validateEntries }}
      >
        {() => null}
      </form.Field>
      <div className="flex flex-col gap-[var(--space-2)]">
        <div className="flex items-center gap-[var(--space-1)]">
          <Typography variant="h6">Inventory count products</Typography>
          <Chip color="inherit" size="s" variant="soft">
            {entriesCount.toLocaleString('en-US')}
          </Chip>
        </div>
        <StockContext value={stock}>
          <DataTable
            rowVirtualization={rowVirtualization}
            bodyRef={bodyRef}
            ariaLabel="Inventory count entries"
            columns={columns}
            data={entries}
            emptyMessage="No products in this inventory count."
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
        </StockContext>
      </div>

      <form.Subscribe
        selector={(state) =>
          [
            getInventoryCountEntriesCount(state.values),
            hasOnlyBlankInventoryCountEntry(state.values.inventoryCountEntries),
          ] as const
        }
      >
        {([count, onlyBlank]) => (
          <InventoryCountActions
            errorSummary={errorSummary}
            count={count}
            deleteDisabled={disabled || onlyBlank}
            onClearSelection={clearSelection}
            onDeleteSelected={deleteSelectedRows}
            isSubmitting={disabled}
            selectedCount={selectedCount}
          />
        )}
      </form.Subscribe>
    </>
  );
};
