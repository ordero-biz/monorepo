import { describe, expect, it, vi } from 'vitest';
import { createEntryBlurStore } from './entryBlur';

describe('entry blur history', () => {
  it('retains blur across unmounts and only notifies the affected cell', () => {
    const store = createEntryBlurStore();
    const first = vi.fn();
    const other = vi.fn();
    const unsubscribe = store.subscribe('a.quantity', first);
    store.subscribe('b.quantity', other);
    store.mark('a.quantity');
    store.mark('a.quantity');
    expect(first).toHaveBeenCalledTimes(1);
    expect(other).not.toHaveBeenCalled();
    unsubscribe();
    expect(store.has('a.quantity')).toBe(true);
    store.mark('b.quantity');
    store.forget(['a.quantity']);
    expect(first).toHaveBeenCalledTimes(1);
    expect(store.has('a.quantity')).toBe(false);
    expect(store.has('b.quantity')).toBe(true);
    store.reset();
    expect(other).toHaveBeenCalledTimes(2);
    expect(store.has('b.quantity')).toBe(false);
  });
});
