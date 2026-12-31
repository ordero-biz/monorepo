import { useSelector } from '@tanstack/react-store';
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { canRevealCell, createCollectionBlurStore } from './collectionBlur';

it('preserves blur across remounts and only rerenders changed cells', () => {
  const store = createCollectionBlurStore();
  const useBlur = (key: string) =>
    useSelector(store, (state) => state.blurred.has(key));
  const first = renderHook(() => useBlur('a.quantity'));
  const renderOther = vi.fn();
  const other = renderHook(() => {
    renderOther();
    return useBlur('b.quantity');
  });
  renderOther.mockClear();

  act(() => store.actions.mark('a.quantity'));
  expect(first.result.current).toBe(true);
  expect(renderOther).not.toHaveBeenCalled();
  first.unmount();

  const remounted = renderHook(() => useBlur('a.quantity'));
  expect(remounted.result.current).toBe(true);
  act(() => store.actions.mark('b.quantity'));
  act(() => store.actions.forget(['a.quantity']));
  expect(remounted.result.current).toBe(false);
  expect(other.result.current).toBe(true);
  act(() => store.actions.reset());
  expect(other.result.current).toBe(false);
});

it('tracks submitted IDs across row moves and forgets deleted and reset rows', () => {
  const store = createCollectionBlurStore();
  store.actions.recordSubmission([{ clientId: 'a' }, { clientId: 'b' }]);
  const visible = (id: string) =>
    canRevealCell(store.get(), id, `${id}.quantity`);
  expect(visible('c')).toBe(false);
  store.actions.mark('c.quantity');
  expect(visible('c')).toBe(true);
  store.actions.forget(['a.quantity'], new Set(['a']));
  expect(visible('a')).toBe(false);
  expect(visible('b')).toBe(true);
  store.actions.reset();
  expect(visible('b')).toBe(false);
  expect(visible('c')).toBe(false);
});
