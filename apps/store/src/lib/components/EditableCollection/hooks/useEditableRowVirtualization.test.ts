import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import {
  useContainedRowVirtualization,
  useEditableRowVirtualization,
} from './useEditableRowVirtualization';

it('virtualizes only above 30 rows when adding and removing entries', ({
  onTestFinished,
}) => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  onTestFinished(() => scroll.mockRestore());
  const entries = Array.from({ length: 31 }, (_, index) => ({
    clientId: String(index),
  }));
  const small = entries.slice(0, 30);
  const { result, rerender } = renderHook(
    (rows: typeof entries) =>
      useEditableRowVirtualization(rows, {
        threshold: 30,
        estimateRowHeight: () => 65,
      }),
    {
      initialProps: small,
    }
  );
  expect(result.current.rowVirtualization).toBeUndefined();

  rerender(entries);
  expect(result.current.rowVirtualization).toBeDefined();

  rerender(small);
  expect(result.current.rowVirtualization).toBeUndefined();
});

it('retains both endpoints and the pinned row with its neighbors after deletion', ({
  onTestFinished,
}) => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  onTestFinished(() => scroll.mockRestore());
  const entries = Array.from({ length: 100 }, (_, index) => ({
    clientId: `item-${index}`,
  }));
  const { result, rerender } = renderHook(
    (rows: typeof entries) =>
      useEditableRowVirtualization(rows, {
        threshold: 30,
        estimateRowHeight: () => 65,
      }),
    {
      initialProps: entries,
    }
  );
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

it('renders every row when virtualization is omitted', () => {
  const rows = Array.from({ length: 500 }, (_, i) => ({ clientId: String(i) }));
  const { result } = renderHook(() => useEditableRowVirtualization(rows));
  expect(result.current.rowVirtualization).toBeUndefined();
});

it('uses the local viewport and the offset of each table in a shared scroll area', ({
  onTestFinished,
}) => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const viewport = document.createElement('div');
  Object.defineProperty(viewport, 'clientHeight', { value: 300 });
  const viewportRef = { current: viewport };
  const rows = Array.from({ length: 100 }, (_, i) => ({ clientId: String(i) }));
  const options = { threshold: 30, estimateRowHeight: () => 50 };
  const { result, rerender } = renderHook(
    (entries: typeof rows) => ({
      first: useContainedRowVirtualization(entries, options, viewportRef),
      second: useContainedRowVirtualization(entries, options, viewportRef),
    }),
    { initialProps: rows.slice(0, 30) }
  );
  expect(result.current.first.rowVirtualization).toBeUndefined();
  const first = document.createElement('tbody');
  const second = document.createElement('tbody');
  viewport.append(first, second);
  result.current.first.bodyRef.current = first;
  result.current.second.bodyRef.current = second;
  second.getBoundingClientRect = () =>
    new DOMRect(0, 5000 - viewport.scrollTop, 300, 5000);
  rerender(rows);
  const mounted = (table: typeof result.current.first) =>
    table.rowVirtualization?.rows.map((row) => row.index);
  const scroll = (top: number) =>
    act(() => {
      viewport.scrollTop = top;
      viewport.dispatchEvent(new Event('scroll'));
    });
  scroll(2500);
  expect(mounted(result.current.first)).toContain(50);
  expect(mounted(result.current.second)).not.toContain(50);
  scroll(7500);
  expect(mounted(result.current.first)).not.toContain(50);
  expect(mounted(result.current.second)).toContain(50);
  act(() => result.current.first.pinRow('50'));
  expect(mounted(result.current.first)).toEqual(
    expect.arrayContaining([0, 49, 50, 51, 99])
  );
});
