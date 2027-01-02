'use client';

import { useMemo } from 'react';
import type { DataTableProps } from './types';

type ResizeRow = NonNullable<
  DataTableProps<unknown>['rowVirtualization']
>['resizeRow'];

const hasOpenDetails = (expandedRows: Record<string, boolean>) => {
  for (const id in expandedRows) {
    if (Object.hasOwn(expandedRows, id) && expandedRows[id]) return true;
  }
  return false;
};

export const useVirtualizedRowDetails = (
  rows: readonly { id: string }[],
  expandedRows: Record<string, boolean>,
  resizeRow: ResizeRow
) => {
  // Rebind when the row model changes (including sorting), but keep the same
  // ref for every row whose own expansion state stays the same.
  const refs = useMemo(() => {
    if (!resizeRow) return;
    const measure =
      (expanded: boolean) => (row: HTMLTableRowElement | null) => {
        if (!row) return;
        const index = Number(row.dataset.index);
        if (!rows[index]) return;
        const detail = expanded ? row.nextElementSibling : null;
        const observer = new ResizeObserver(() => {
          if (!row.isConnected) return;
          resizeRow(
            index,
            row.getBoundingClientRect().height +
              (detail?.getBoundingClientRect().height ?? 0)
          );
        });
        observer.observe(row);
        if (detail) observer.observe(detail);
        return () => observer.disconnect();
      };
    return { collapsed: measure(false), expanded: measure(true) };
  }, [resizeRow, rows]);

  return useMemo(() => {
    if (!refs) return;
    // Offscreen details count as physical rows for accessible row positions.
    let detailsBefore: number[] | undefined;
    if (hasOpenDetails(expandedRows)) {
      detailsBefore = [0];
      for (const row of rows) {
        detailsBefore.push(
          detailsBefore[detailsBefore.length - 1] +
            Number(!!expandedRows[row.id])
        );
      }
    }

    return {
      bodyRowCount: rows.length + (detailsBefore?.[rows.length] ?? 0),
      detailsBefore,
      getMeasureRef: (id: string) =>
        expandedRows[id] ? refs.expanded : refs.collapsed,
    };
  }, [refs, rows, expandedRows]);
};
