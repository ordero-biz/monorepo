import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useProductRowVirtualization } from './useProductRowVirtualization';

it('virtualizes only above 30 rows when adding and removing entries', ({
  onTestFinished,
}) => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  onTestFinished(() => scroll.mockRestore());
  const entries = Array.from({ length: 31 }, (_, index) => ({
    clientId: String(index),
    productVariant: null,
  }));
  const small = entries.slice(0, 30);
  const { result, rerender } = renderHook(useProductRowVirtualization, {
    initialProps: small,
  });
  expect(result.current.rowVirtualization).toBeUndefined();

  rerender(entries);
  expect(result.current.rowVirtualization).toBeDefined();

  rerender(small);
  expect(result.current.rowVirtualization).toBeUndefined();
});

it('retains both endpoints and the pinned product with its neighbors after deletion', ({
  onTestFinished,
}) => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  onTestFinished(() => scroll.mockRestore());
  const entries = Array.from({ length: 100 }, (_, index) => ({
    clientId: `item-${index}`,
    productVariant: null,
  }));
  const { result, rerender } = renderHook(useProductRowVirtualization, {
    initialProps: entries,
  });
  // Attach the table body so the hook keeps focus tracking enabled across updates.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    }
  );
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const body = document.createElement('tbody');
  result.current.bodyRef.current = body;
  rerender([...entries]);
  const mounted = () =>
    result.current.rowVirtualization?.rows.map((row) => row.index);
  expect(mounted()).not.toContain(50);
  act(() => result.current.pinRow('item-50'));
  expect(mounted()).toEqual(expect.arrayContaining([0, 49, 50, 51, 99]));
  rerender(entries.slice(1));
  expect(mounted()).toEqual(expect.arrayContaining([0, 48, 49, 50, 98]));
  rerender(entries.slice(1).filter((entry) => entry.clientId !== 'item-50'));
  expect(mounted()).not.toContain(50);
});
