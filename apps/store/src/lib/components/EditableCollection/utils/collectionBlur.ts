import { createStore } from '@tanstack/react-store';

// Each editor keeps blur history across virtual unmounts and row moves.
export const createCollectionBlurStore = () =>
  createStore(new Set<string>(), ({ setState }) => ({
    mark(key: string) {
      setState((keys) => (keys.has(key) ? keys : new Set(keys).add(key)));
    },
    forget(removed: string[]) {
      setState((keys) => {
        if (!removed.some((key) => keys.has(key))) return keys;
        const next = new Set(keys);
        for (const key of removed) next.delete(key);
        return next;
      });
    },
    reset() {
      setState(() => new Set<string>());
    },
  }));

export type CollectionBlurStore = ReturnType<typeof createCollectionBlurStore>;
