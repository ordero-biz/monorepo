import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useSupplyRowVirtualization } from './useSupplyRowVirtualization';

it('virtualizes above 30 rows and remembers the full-table preference across the threshold', ({
  onTestFinished,
}) => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  onTestFinished(() => scroll.mockRestore());
  const entries = Array.from({ length: 31 }, (_, index) => ({
    clientId: String(index),
    productVariant: null,
  }));
  const small = entries.slice(0, 30);
  const { result, rerender } = renderHook(useSupplyRowVirtualization, {
    initialProps: small,
  });
  expect(result.current.canToggleRowVirtualization).toBe(false);
  expect(result.current.rowVirtualization).toBeUndefined();

  rerender(entries);
  expect(result.current.canToggleRowVirtualization).toBe(true);
  expect(result.current.rowVirtualization).toBeDefined();
  act(() => result.current.toggleShowAllRows());
  expect(result.current.showAllRows).toBe(true);
  expect(result.current.rowVirtualization).toBeUndefined();

  rerender(small);
  expect(result.current.canToggleRowVirtualization).toBe(false);
  rerender(entries);
  expect(result.current.rowVirtualization).toBeUndefined();
  act(() => result.current.toggleShowAllRows());
  expect(result.current.showAllRows).toBe(false);
  expect(result.current.rowVirtualization).toBeDefined();
});
