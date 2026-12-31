import { useCallback, useLayoutEffect, useRef } from 'react';
import { useScrollAfterAppend } from './useScrollAfterAppend';

type RemovalStrategy =
  | { removeRow: (index: number) => Promise<void> | void; removeRows?: never }
  | {
      removeRows: (ids: Set<string>) => Promise<void> | void;
      removeRow?: never;
    };

type UseEditableTableRowsArgs<TRow extends { clientId: string }> =
  RemovalStrategy & {
    rowsCount: number;
    getRows: () => TRow[];
    isSubmitting: () => boolean;
    pushRow: (row: TRow) => void;
    createEmptyRow: (clientId: string) => TRow;
    hasOnlyBlankRow: (rows: TRow[]) => boolean;
    clearSelection: () => void;
  };

export const useEditableTableRows = <TRow extends { clientId: string }>({
  rowsCount,
  getRows,
  isSubmitting,
  pushRow,
  removeRows,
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
    removeRows,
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
      removeRows,
      removeRow,
      createEmptyRow,
      hasOnlyBlankRow,
      clearSelection,
    };
  }, [
    getRows,
    isSubmitting,
    pushRow,
    removeRows,
    removeRow,
    createEmptyRow,
    hasOnlyBlankRow,
    clearSelection,
  ]);

  const pushEmptyRow = useCallback(() => {
    const { createEmptyRow: createRow, pushRow: push } = latestRef.current;
    push(createRow(`new-${nextClientId.current++}`));
  }, []);

  const appendRow = useCallback(() => {
    if (!latestRef.current.isSubmitting()) pushEmptyRow();
  }, [pushEmptyRow]);

  const appendRowAndScroll = useCallback(() => {
    if (latestRef.current.isSubmitting()) return;
    scheduleScroll(latestRef.current.getRows().length + 1);
    pushEmptyRow();
  }, [pushEmptyRow, scheduleScroll]);

  const deleteRows = useCallback(
    async (clientIds: Set<string>) => {
      const {
        clearSelection: clear,
        getRows: readRows,
        hasOnlyBlankRow: isOnlyBlank,
        isSubmitting: checkSubmitting,
        removeRows: removeMany,
        removeRow: remove,
      } = latestRef.current;

      if (checkSubmitting() || isOnlyBlank(readRows())) {
        return;
      }

      if (removeMany) {
        await removeMany(clientIds);
      } else if (remove) {
        const indexes = readRows().flatMap((row, index) =>
          clientIds.has(row.clientId) ? [index] : []
        );

        for (const index of indexes.reverse()) {
          await remove(index);
        }
      }
      if (readRows().length === 0) {
        pushEmptyRow();
      }

      clear();
    },
    [pushEmptyRow]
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
