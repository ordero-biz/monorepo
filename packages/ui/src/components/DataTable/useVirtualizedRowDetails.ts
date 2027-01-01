'use client';

import { useMemo } from 'react';
import type { DataTableProps } from './types';

type ResizeRow = NonNullable<
  DataTableProps<unknown>['rowVirtualization']
>['resizeRow'];

export const useVirtualizedRowDetails = (
  rows: readonly { id: string }[],
  expandedRows: Record<string, boolean>,
  resizeRow: ResizeRow
) =>
  useMemo(() => {
    if (!resizeRow) return;

    // Count expanded details even when the virtual range skips their parents.
    // Collapsing a row can leave a false entry in the expansion state.
    let detailsBefore: number[] | undefined;
    if (Object.values(expandedRows).some(Boolean)) {
      detailsBefore = [0];
      for (const row of rows) {
        detailsBefore.push(
          detailsBefore[detailsBefore.length - 1] +
            Number(!!expandedRows[row.id])
        );
      }
    }

    // The virtualizer owns one item per parent, including its open details.
    const measureGroup = (row: HTMLTableRowElement | null) => {
      if (!row) return;
      const index = Number(row.dataset.index);
      const detail = expandedRows[rows[index].id]
        ? row.nextElementSibling
        : null;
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

    return {
      bodyRowCount: rows.length + (detailsBefore?.[rows.length] ?? 0),
      detailsBefore,
      measureGroup,
    };
  }, [resizeRow, rows, expandedRows]);
