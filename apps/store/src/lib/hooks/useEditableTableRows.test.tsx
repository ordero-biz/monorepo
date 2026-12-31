import { act, renderHook } from '@testing-library/react';
import { useEditableTableRows } from './useEditableTableRows';

type TestRow = {
  clientId: string;
  label: string;
};

const createEmptyRow = (clientId: string): TestRow => ({
  clientId,
  label: '',
});

const hasOnlyBlankRow = (rows: TestRow[]) =>
  rows.length === 1 && rows[0].label === '';

describe('useEditableTableRows', () => {
  it('appends rows with incremental clientIds and schedules scroll on appendRowAndScroll', () => {
    let rows: TestRow[] = [{ clientId: 'initial', label: 'Item 1' }];
    const clearSelection = vi.fn();
    const scrollIntoView = vi.fn();
    const button = document.createElement('button');
    button.scrollIntoView = scrollIntoView;

    const { result, rerender } = renderHook(
      ({ currentRows }) =>
        useEditableTableRows({
          rowsCount: currentRows.length,
          getRows: () => rows,
          isSubmitting: () => false,
          pushRow: (row) => {
            rows = [...rows, row];
          },
          removeRow: (index) => {
            rows = rows.filter((_, i) => i !== index);
          },
          createEmptyRow,
          hasOnlyBlankRow,
          clearSelection,
        }),
      { initialProps: { currentRows: rows } }
    );

    result.current.addRowButtonRef.current = button;
    const initialAppendRowAndScroll = result.current.appendRowAndScroll;
    const initialDeleteRow = result.current.deleteRow;
    const initialDeleteRows = result.current.deleteRows;

    act(() => {
      result.current.appendRowAndScroll();
    });

    expect(rows).toEqual([
      { clientId: 'initial', label: 'Item 1' },
      { clientId: 'new-0', label: '' },
    ]);

    rerender({ currentRows: rows });

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(result.current.appendRowAndScroll).toBe(initialAppendRowAndScroll);
    expect(result.current.deleteRow).toBe(initialDeleteRow);
    expect(result.current.deleteRows).toBe(initialDeleteRows);
  });

  it('blocks both append actions without scheduling a scroll during submission', () => {
    const pushRow = vi.fn();
    const button = document.createElement('button');
    button.scrollIntoView = vi.fn();
    const { result, rerender } = renderHook(
      ({ count, submitting }) =>
        useEditableTableRows<TestRow>({
          rowsCount: count,
          getRows: () => [createEmptyRow('initial')],
          isSubmitting: () => submitting,
          pushRow,
          removeRow: vi.fn(),
          createEmptyRow,
          hasOnlyBlankRow,
          clearSelection: vi.fn(),
        }),
      { initialProps: { count: 1, submitting: true } }
    );
    result.current.addRowButtonRef.current = button;
    result.current.appendRow();
    result.current.appendRowAndScroll();
    expect(pushRow).not.toHaveBeenCalled();
    rerender({ count: 2, submitting: false });
    expect(button.scrollIntoView).not.toHaveBeenCalled();
    result.current.appendRow();
    expect(pushRow).toHaveBeenCalledWith(createEmptyRow('new-0'));
  });

  it('deletes multiple rows in reverse index order and clears selection', async () => {
    let rows: TestRow[] = [
      { clientId: 'a', label: 'Item A' },
      { clientId: 'b', label: 'Item B' },
      { clientId: 'c', label: 'Item C' },
    ];
    const removedIndexes: number[] = [];
    const clearSelection = vi.fn();

    const { result } = renderHook(() =>
      useEditableTableRows({
        rowsCount: rows.length,
        getRows: () => rows,
        isSubmitting: () => false,
        pushRow: (row) => {
          rows = [...rows, row];
        },
        removeRow: (index) => {
          removedIndexes.push(index);
          rows = rows.filter((_, i) => i !== index);
        },
        createEmptyRow,
        hasOnlyBlankRow,
        clearSelection,
      })
    );

    await act(async () => {
      await result.current.deleteRows(new Set(['a', 'c']));
    });

    expect(removedIndexes).toEqual([2, 0]);
    expect(rows).toEqual([{ clientId: 'b', label: 'Item B' }]);
    expect(clearSelection).toHaveBeenCalledTimes(1);
  });

  it('appends a blank placeholder row when all rows are deleted', async () => {
    let rows: TestRow[] = [{ clientId: 'a', label: 'Item A' }];
    const clearSelection = vi.fn();

    const { result } = renderHook(() =>
      useEditableTableRows({
        rowsCount: rows.length,
        getRows: () => rows,
        isSubmitting: () => false,
        pushRow: (row) => {
          rows = [...rows, row];
        },
        removeRow: (index) => {
          rows = rows.filter((_, i) => i !== index);
        },
        createEmptyRow,
        hasOnlyBlankRow,
        clearSelection,
      })
    );

    await act(async () => {
      await result.current.deleteRow('a');
    });

    expect(rows).toEqual([{ clientId: 'new-0', label: '' }]);
    expect(clearSelection).toHaveBeenCalledTimes(1);
  });

  it('does not delete when submitting or when only a blank row remains', async () => {
    let rows: TestRow[] = [{ clientId: 'a', label: '' }];
    const removeRow = vi.fn();
    const clearSelection = vi.fn();

    const { result, rerender } = renderHook(
      ({ submitting }) =>
        useEditableTableRows({
          rowsCount: rows.length,
          getRows: () => rows,
          isSubmitting: () => submitting,
          pushRow: (row) => {
            rows = [...rows, row];
          },
          removeRow,
          createEmptyRow,
          hasOnlyBlankRow,
          clearSelection,
        }),
      { initialProps: { submitting: false } }
    );

    await act(async () => {
      await result.current.deleteRow('a');
    });

    expect(removeRow).not.toHaveBeenCalled();
    expect(clearSelection).not.toHaveBeenCalled();

    rows = [{ clientId: 'a', label: 'Item A' }];
    rerender({ submitting: true });

    await act(async () => {
      await result.current.deleteRow('a');
    });

    expect(removeRow).not.toHaveBeenCalled();
    expect(clearSelection).not.toHaveBeenCalled();
  });
});
