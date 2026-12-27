import {
  defaultRangeExtractor,
  type Range,
  useWindowVirtualizer,
} from '@tanstack/react-virtual';
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { SupplyTableRow } from '../types';

const rowVirtualizationThreshold = 30;

// Keep the complete model for selection, totals and validation. Only the
// rendered rows change as the document scrolls.
export const useSupplyRowVirtualization = (entries: SupplyTableRow[]) => {
  const [showAllRows, setShowAllRows] = useState(false);
  const toggleShowAllRows = useCallback(
    () => setShowAllRows((previous) => !previous),
    []
  );
  const canToggleRowVirtualization =
    entries.length > rowVirtualizationThreshold;
  const enabled = canToggleRowVirtualization && !showAllRows;
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const [margin, setMargin] = useState(0);
  const [focusedId, setFocusedId] = useState<string>();
  const getItemKey = useCallback(
    (index: number) => entries[index].clientId,
    [entries]
  );
  const focusedRowIndex = useMemo(
    () =>
      focusedId
        ? entries.findIndex((entry) => entry.clientId === focusedId)
        : -1,
    [entries, focusedId]
  );
  const rangeExtractor = useCallback(
    (range: Range) => {
      // Keep native Tab entry from either end and retain focus on long scrolls.
      const indices = new Set(defaultRangeExtractor(range));
      indices.add(0);
      indices.add(range.count - 1);
      if (focusedRowIndex >= 0) {
        for (
          let i = Math.max(0, focusedRowIndex - 1);
          i <= Math.min(range.count - 1, focusedRowIndex + 1);
          i++
        )
          indices.add(i);
      }
      return Array.from(indices).sort((a, b) => a - b);
    },
    [focusedRowIndex]
  );
  const virtualizer = useWindowVirtualizer<HTMLTableRowElement>({
    enabled,
    count: entries.length,
    getItemKey,
    rangeExtractor,
    // Skip the window adapter's render-time scrollY. Core starts at the
    // server range and adopts the restored position when it attaches.
    initialOffset: undefined,
    initialRect: { width: 0, height: 900 },
    // Populated rows include a product thumbnail. Match their usual height
    // so measuring overscan above a restored viewport doesn't shift it.
    estimateSize: (index) => (entries[index].productVariant ? 73 : 65),
    overscan: 4,
    scrollMargin: margin,
  });
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!enabled || !body) {
      setFocusedId(undefined);
      return;
    }
    const updateMargin = () =>
      setMargin(body.getBoundingClientRect().top + window.scrollY);
    updateMargin();
    const observer = new ResizeObserver(updateMargin);
    observer.observe(body.closest('form') ?? body);
    window.addEventListener('resize', updateMargin);
    const rememberRow = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      const index = event.target.closest('tr')?.dataset.index;
      if (index !== undefined) setFocusedId(entries[Number(index)]?.clientId);
    };
    body.addEventListener('focusin', rememberRow);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateMargin);
      body.removeEventListener('focusin', rememberRow);
    };
  }, [enabled, entries]);

  const virtualRows = virtualizer.getVirtualItems().map((item, i, list) => ({
    index: item.index,
    spacerHeightBefore: i === 0 ? 0 : Math.max(0, item.start - list[i - 1].end),
  }));
  return {
    showAllRows,
    toggleShowAllRows,
    canToggleRowVirtualization,
    bodyRef,
    pinRow: setFocusedId,
    rowVirtualization: enabled
      ? { measureRow: virtualizer.measureElement, rows: virtualRows }
      : undefined,
  };
};
