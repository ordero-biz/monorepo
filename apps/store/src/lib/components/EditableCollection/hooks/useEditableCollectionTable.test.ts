import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useEditableCollectionTable } from '../index';

it('exposes append with scrolling and restricts bulk deletion to selected rows', async () => {
  const rows = [{ clientId: 'a' }, { clientId: 'b' }];
  const removeRows = vi.fn();
  const { result } = renderHook(() =>
    useEditableCollectionTable({
      rows,
      getRows: () => rows,
      isSubmitting: () => false,
      createEmptyRow: (clientId) => ({ clientId }),
      hasOnlyBlankRow: () => false,
      getRowCheckboxAriaLabel: (row) => row.clientId,
      selectAllCheckboxAriaLabel: 'Select all',
      pushRow: vi.fn(),
      removeRows,
    })
  );
  expect(result.current).not.toHaveProperty('appendRow');
  expect(result.current).not.toHaveProperty('deleteRows');
  expect(result.current.appendRowAndScroll).toBeTypeOf('function');
  expect(result.current.deleteRow).toBeTypeOf('function');
  act(() => result.current.selection.onRowSelectionChange({ b: true }));
  expect(result.current.selectedCount).toBe(1);
  await act(async () => {
    await result.current.deleteSelectedRows();
  });
  expect(removeRows).toHaveBeenCalledExactlyOnceWith(new Set(['b']));
  expect(result.current.selectedCount).toBe(0);
});
