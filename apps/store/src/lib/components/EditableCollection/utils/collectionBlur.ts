import { createStore } from '@tanstack/react-store';
import type { CollectionRow } from '../types';

export type CollectionInteraction = {
  blurred: ReadonlySet<string>;
  // Editors with dependent validation can scope submit visibility to existing rows.
  submittedIds?: ReadonlySet<string>;
};

export const canRevealCell = (
  state: CollectionInteraction,
  id: string,
  key: string
) => state.blurred.has(key) || state.submittedIds?.has(id);

// Interaction history belongs to stable IDs, including while inputs are unmounted.
export const createCollectionBlurStore = () =>
  createStore(
    { blurred: new Set<string>() } as CollectionInteraction,
    ({ setState }) => ({
      mark(key: string) {
        setState((state) =>
          state.blurred.has(key)
            ? state
            : { ...state, blurred: new Set(state.blurred).add(key) }
        );
      },
      recordSubmission(rows: readonly CollectionRow[]) {
        setState((state) => ({
          ...state,
          submittedIds: new Set(rows.map((row) => row.clientId)),
        }));
      },
      forget(removed: string[], ids?: ReadonlySet<string>) {
        setState((state) => {
          if (
            !state.submittedIds &&
            !removed.some((key) => state.blurred.has(key))
          )
            return state;
          const blurred = new Set(state.blurred);
          for (const key of removed) blurred.delete(key);
          const submittedIds =
            state.submittedIds && new Set(state.submittedIds);
          if (submittedIds && ids)
            for (const id of ids) submittedIds.delete(id);
          return { blurred, submittedIds };
        });
      },
      reset() {
        setState((state) => ({
          blurred: new Set<string>(),
          submittedIds: state.submittedIds && new Set<string>(),
        }));
      },
    })
  );

export type CollectionBlurStore = ReturnType<typeof createCollectionBlurStore>;
