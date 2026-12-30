import { useDataTableSelection } from '@ordero/ui';
import { useEditableTableRows } from '@/lib/hooks/useEditableTableRows';
import type { CollectionRow } from '../types';
import type { RowVirtualizationOptions } from './useEditableRowVirtualization';
import { useFixedCollectionTable } from './useFixedCollectionTable';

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
  const table = useFixedCollectionTable({ rows, virtualization });
  const { getRowId } = table;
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
    ...table,
    clearSelection,
    selection,
    selectedCount: selectedRows.length,
    deleteSelectedRows: () => deleteRows(new Set(selectedRows.map(getRowId))),
  };
};
