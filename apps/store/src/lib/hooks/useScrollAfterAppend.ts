import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

export const useScrollAfterAppend = <TElement extends HTMLElement>(
  count: number
) => {
  const targetRef = useRef<TElement>(null);
  const countRef = useRef(count);
  const pendingCountRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    countRef.current = count;
  }, [count]);

  const scheduleScroll = useCallback((nextCount?: number) => {
    pendingCountRef.current = nextCount ?? countRef.current + 1;
  }, []);

  useEffect(() => {
    if (pendingCountRef.current !== count) {
      return;
    }

    pendingCountRef.current = null;
    targetRef.current?.scrollIntoView?.({
      block: 'center',
      inline: 'nearest',
    });
  }, [count]);

  return {
    targetRef,
    scheduleScroll,
  };
};
