import {
  defaultRangeExtractor,
  type Range,
  useVirtualizer,
  useWindowVirtualizer,
  type Virtualizer,
} from '@tanstack/react-virtual';
import {
  type RefObject,
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { CollectionRow } from '../types';

export type RowVirtualizationOptions<Row> = {
  threshold: number;
  estimateRowHeight: (row: Row) => number;
};

// Only mounted controls change with scroll. The full model drives selection and validation.
const useRowRange = <Row extends CollectionRow>(
  entries: readonly Row[],
  options?: RowVirtualizationOptions<Row>,
  viewportRef?: RefObject<HTMLDivElement | null>
) => {
  const enabled = !!options && entries.length > options.threshold;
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
  const config = {
    enabled,
    count: entries.length,
    getItemKey,
    rangeExtractor,
    // Skip the window adapter's render-time scrollY. Core starts at the
    // server range and adopts the restored position when it attaches.
    initialOffset: undefined,
    initialRect: { width: 0, height: 900 },
    // Match measured heights above a restored viewport to avoid a scroll jump.
    estimateSize: (index: number) =>
      options?.estimateRowHeight(entries[index]) ?? 0,
    overscan: 4,
    scrollMargin: margin,
  };
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!enabled || !body) {
      setFocusedId(undefined);
      return;
    }
    const viewport = viewportRef?.current;
    const updateMargin = () => {
      const top = body.getBoundingClientRect().top;
      setMargin(
        viewport
          ? top -
              viewport.getBoundingClientRect().top -
              viewport.clientTop +
              viewport.scrollTop
          : top + window.scrollY
      );
    };
    updateMargin();
    const observer = new ResizeObserver(updateMargin);
    // A preceding table or error summary can move this body inside a fixed viewport.
    observer.observe(
      viewport?.firstElementChild ??
        body.closest('form, [data-entry-editor]') ??
        body
    );
    window.addEventListener('resize', updateMargin);
    const rememberRow = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      const row = event.target.closest('tr');
      const index = row?.dataset.index ?? row?.dataset.detailIndex;
      if (index !== undefined) setFocusedId(entries[Number(index)]?.clientId);
    };
    body.addEventListener('focusin', rememberRow);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateMargin);
      body.removeEventListener('focusin', rememberRow);
    };
  }, [enabled, entries, viewportRef]);

  return { bodyRef, pinRow: setFocusedId, config };
};

const getRowVirtualization = <Scroll extends Element | Window>(
  virtualizer: Virtualizer<Scroll, HTMLTableRowElement, string>
) => {
  if (!virtualizer.options.enabled) return undefined;
  const virtualRows = virtualizer.getVirtualItems().map((item, i, list) => ({
    index: item.index,
    spacerHeightBefore: i === 0 ? 0 : Math.max(0, item.start - list[i - 1].end),
  }));
  return {
    measureRow: virtualizer.measureElement,
    resizeRow: virtualizer.resizeItem,
    rows: virtualRows,
  };
};

export const useEditableRowVirtualization = <Row extends CollectionRow>(
  entries: readonly Row[],
  options?: RowVirtualizationOptions<Row>
) => {
  const { config, ...table } = useRowRange(entries, options);
  const virtualizer = useWindowVirtualizer<HTMLTableRowElement, string>(config);
  return { ...table, rowVirtualization: getRowVirtualization(virtualizer) };
};

export const useContainedRowVirtualization = <Row extends CollectionRow>(
  entries: readonly Row[],
  options: RowVirtualizationOptions<Row>,
  viewportRef: RefObject<HTMLDivElement | null>
) => {
  const { config, ...table } = useRowRange(entries, options, viewportRef);
  const virtualizer = useVirtualizer<
    HTMLDivElement,
    HTMLTableRowElement,
    string
  >({
    ...config,
    getScrollElement: () => viewportRef.current,
  });
  const scrollToRow = useCallback(
    (index: number) => virtualizer.scrollToIndex(index, { align: 'center' }),
    [virtualizer]
  );
  return {
    ...table,
    rowVirtualization: getRowVirtualization(virtualizer),
    scrollToRow: config.enabled ? scrollToRow : undefined,
  };
};
