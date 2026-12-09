import { useCallback, useEffect, useRef } from 'react';

export const useScrollAfterAppend = <TElement extends HTMLElement>(
  count: number
) => {
  const targetRef = useRef<TElement>(null);
  const pendingCountRef = useRef<number | null>(null);

  const scheduleScroll = useCallback(
    (nextCount = count + 1) => {
      pendingCountRef.current = nextCount;
    },
    [count]
  );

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
