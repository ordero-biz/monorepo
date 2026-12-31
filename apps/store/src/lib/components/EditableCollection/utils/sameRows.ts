import type { CollectionRow } from '../types';

// Compare only the structural data that the table reads. Cells subscribe independently.
export const compareCollectionRows =
  <Row extends CollectionRow>(selectLabelSource: (row: Row) => unknown) =>
  (previous: readonly Row[], next: readonly Row[]) =>
    previous === next ||
    (previous.length === next.length &&
      previous.every(
        (row, index) =>
          row.clientId === next[index].clientId &&
          selectLabelSource(row) === selectLabelSource(next[index])
      ));
