import { useCallback, useSyncExternalStore } from 'react';

// Blur follows a cell across virtual unmounts and row moves. Only mounted
// consumers of that cell need to hear about its changes.
export function createEntryBlurStore() {
  const blurred = new Set<string>();
  const listeners = new Map<string, Set<() => void>>();

  const notify = (key: string) => {
    for (const listener of listeners.get(key) ?? []) listener();
  };
  const forget = (keys: Iterable<string>) => {
    for (const key of keys) {
      if (blurred.delete(key)) notify(key);
    }
  };

  return {
    has: (key: string) => blurred.has(key),
    subscribe(key: string, listener: () => void) {
      const group = listeners.get(key) ?? new Set<() => void>();
      listeners.set(key, group);
      group.add(listener);
      return () => {
        group.delete(listener);
        if (!group.size) listeners.delete(key);
      };
    },
    mark(key: string) {
      if (blurred.has(key)) return;
      blurred.add(key);
      notify(key);
    },
    forget,
    reset: () => forget(blurred),
  };
}

export type EntryBlurStore = ReturnType<typeof createEntryBlurStore>;

export function useEntryBlur(store: EntryBlurStore, key: string) {
  return useSyncExternalStore(
    useCallback((listener) => store.subscribe(key, listener), [store, key]),
    () => store.has(key),
    () => false
  );
}
