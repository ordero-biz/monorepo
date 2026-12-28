import { useDataTableSelection } from '@ordero/ui';
import { useRef } from 'react';
import { useEditableTableRows } from '@/lib/hooks/useEditableTableRows';
import type { CollectionRow } from '../types';
import {
  type RowVirtualizationOptions,
  useEditableRowVirtualization,
} from './useEditableRowVirtualization';

const getRowId = (row: CollectionRow) => row.clientId;

type Options<Row extends CollectionRow, Entry extends Row> = {
  rows: Row[];
  virtualization?: RowVirtualizationOptions<Row>;
  getRowCheckboxAriaLabel: (row: Row) => string;
  selectAllCheckboxAriaLabel: string;
  getRows: () => Entry[];
  isSubmitting: () => boolean;
  pushRow: (entry: Entry) => void;
  removeRows: (ids: Set<string>) => void;
  createEmptyRow: (id: string) => Entry;
  hasOnlyBlankRow: (rows: Entry[]) => boolean;
};

// Structural rows may omit live cell values. Always read current values for mutations.
export const useEditableCollectionTable = <
  Row extends CollectionRow,
  Entry extends Row,
>({
  rows,
  virtualization,
  getRowCheckboxAriaLabel,
  selectAllCheckboxAriaLabel,
  ...mutations
}: Options<Row, Entry>) => {
  // Keep attempt history here when selection changes the action bar's contents.
  const handledAttempt = useRef(0);
  const virtual = useEditableRowVirtualization(rows, virtualization);
  const { clearSelection, selectedRows, selection } = useDataTableSelection({
    data: rows,
    getRowCheckboxAriaLabel,
    getRowId,
    selectAllCheckboxAriaLabel,
  });
  const { addRowButtonRef, appendRowAndScroll, deleteRow, deleteRows } =
    useEditableTableRows<Entry>({
      ...mutations,
      rowsCount: rows.length,
      clearSelection,
    });
  return {
    addRowButtonRef,
    appendRowAndScroll,
    deleteRow,
    bodyRef: virtual.bodyRef,
    rowVirtualization: virtual.rowVirtualization,
    errorRecovery: {
      handledAttempt,
      entries: rows,
      bodyRef: virtual.bodyRef,
      pinRow: virtual.pinRow,
    },
    getRowId,
    clearSelection,
    selection,
    selectedCount: selectedRows.length,
    deleteSelectedRows: () => deleteRows(new Set(selectedRows.map(getRowId))),
  };
};
