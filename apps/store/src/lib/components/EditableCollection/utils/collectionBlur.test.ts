import { useSelector } from '@tanstack/react-store';
import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { createCollectionBlurStore } from './collectionBlur';

it('preserves blur across remounts and only rerenders changed cells', () => {
  const store = createCollectionBlurStore();
  const useBlur = (key: string) => useSelector(store, (keys) => keys.has(key));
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
