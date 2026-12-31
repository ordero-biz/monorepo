import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useFixedCollectionTable } from '../index';

it('retains recovery history across fixed row updates without enabling virtualization', () => {
  const rows = [{ clientId: 'a' }, { clientId: 'b' }];
  const { result, rerender } = renderHook(
    (entries) => useFixedCollectionTable({ rows: entries }),
    { initialProps: rows }
  );
  result.current.errorRecovery.handledAttempt.current = 1;
  const reordered = [...rows].reverse();
  rerender(reordered);
  expect(result.current.getRowId(reordered[0])).toBe('b');
  expect(result.current.errorRecovery.entries).toBe(reordered);
  expect(result.current.errorRecovery.handledAttempt.current).toBe(1);
  expect(result.current.errorRecovery.bodyRef).toBe(result.current.bodyRef);
  expect(result.current.rowVirtualization).toBeUndefined();
});
