import {
  defaultRangeExtractor,
  type Range,
  useWindowVirtualizer,
} from '@tanstack/react-virtual';
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { SupplyTableRow } from './types';

const virtualRowThreshold = 30;

// Keep the complete model for selection, totals and validation. Only the
// rendered rows change as the document scrolls.
export function useSupplyRowWindow(entries: SupplyTableRow[]) {
  const [showAll, setShowAll] = useState(false);
  const toggleShowAll = useCallback(
    () => setShowAll((previous) => !previous),
    []
  );
  const canToggle = entries.length > virtualRowThreshold;
  const enabled = canToggle && !showAll;
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const [margin, setMargin] = useState(0);
  const [focusedId, setFocusedId] = useState<string>();
  const getItemKey = useCallback(
    (index: number) => entries[index].clientId,
    [entries]
  );
  const focused = focusedId
    ? entries.findIndex((entry) => entry.clientId === focusedId)
    : -1;
  const rangeExtractor = useCallback(
    (range: Range) => {
      // Keep native Tab entry from either end and retain focus on long scrolls.
      const indices = new Set(defaultRangeExtractor(range));
      indices.add(0);
      indices.add(range.count - 1);
      if (focused >= 0) {
        for (
          let i = Math.max(0, focused - 1);
          i <= Math.min(range.count - 1, focused + 1);
          i++
        )
          indices.add(i);
      }
      return Array.from(indices).sort((a, b) => a - b);
    },
    [focused]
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

  const items = virtualizer.getVirtualItems().map((item, i, list) => ({
    index: item.index,
    gapBefore: i === 0 ? 0 : Math.max(0, item.start - list[i - 1].end),
  }));
  return {
    showAll,
    toggleShowAll,
    canToggle,
    bodyRef,
    pinRow: setFocusedId,
    rowWindow: enabled
      ? { measureRow: virtualizer.measureElement, items }
      : undefined,
  };
}
