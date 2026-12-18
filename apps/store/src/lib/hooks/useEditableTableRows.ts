import { useCallback, useLayoutEffect, useRef } from 'react';
import { useScrollAfterAppend } from './useScrollAfterAppend';

type UseEditableTableRowsArgs<TRow extends { clientId: string }> = {
  rowsCount: number;
  getRows: () => TRow[];
  isSubmitting: () => boolean;
  pushRow: (row: TRow) => void;
  removeRow: (index: number) => Promise<void> | void;
  createEmptyRow: (clientId: string) => TRow;
  hasOnlyBlankRow: (rows: TRow[]) => boolean;
  clearSelection: () => void;
};

export const useEditableTableRows = <TRow extends { clientId: string }>({
  rowsCount,
  getRows,
  isSubmitting,
  pushRow,
  removeRow,
  createEmptyRow,
  hasOnlyBlankRow,
  clearSelection,
}: UseEditableTableRowsArgs<TRow>) => {
  const nextClientId = useRef(0);
  const { targetRef: addRowButtonRef, scheduleScroll } =
    useScrollAfterAppend<HTMLButtonElement>(rowsCount);

  const latestRef = useRef({
    getRows,
    isSubmitting,
    pushRow,
    removeRow,
    createEmptyRow,
    hasOnlyBlankRow,
    clearSelection,
  });
  useLayoutEffect(() => {
    latestRef.current = {
      getRows,
      isSubmitting,
      pushRow,
      removeRow,
      createEmptyRow,
      hasOnlyBlankRow,
      clearSelection,
    };
  }, [
    getRows,
    isSubmitting,
    pushRow,
    removeRow,
    createEmptyRow,
    hasOnlyBlankRow,
    clearSelection,
  ]);

  const appendRow = useCallback(() => {
    const { createEmptyRow: createRow, pushRow: push } = latestRef.current;
    push(createRow(`new-${nextClientId.current++}`));
  }, []);

  const appendRowAndScroll = useCallback(() => {
    scheduleScroll(latestRef.current.getRows().length + 1);
    appendRow();
  }, [appendRow, scheduleScroll]);

  const deleteRows = useCallback(
    async (clientIds: Set<string>) => {
      const {
        clearSelection: clear,
        getRows: readRows,
        hasOnlyBlankRow: isOnlyBlank,
        isSubmitting: checkSubmitting,
        removeRow: remove,
      } = latestRef.current;

      if (checkSubmitting() || isOnlyBlank(readRows())) {
        return;
      }

      const indexes = readRows().flatMap((row, index) =>
        clientIds.has(row.clientId) ? [index] : []
      );

      for (const index of indexes.reverse()) {
        await remove(index);
      }

      if (readRows().length === 0) {
        appendRow();
      }

      clear();
    },
    [appendRow]
  );

  const deleteRow = useCallback(
    (clientId: string) => deleteRows(new Set([clientId])),
    [deleteRows]
  );

  return {
    addRowButtonRef,
    appendRow,
    appendRowAndScroll,
    deleteRow,
    deleteRows,
  };
};
