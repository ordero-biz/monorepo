'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_PAGE,
  getPaginationSearchInput,
  type PaginationSearchInput,
} from '@/lib/utils/url';

type SetPaginationArgs = {
  page: number;
  replace?: boolean;
  size: number;
  updateSearchParams?: SearchParamsUpdater;
};

type UseListSearchParamsArgs = {
  paginationInput?: PaginationSearchInput;
};

type ResetPaginationArgs = {
  replace?: boolean;
  updateSearchParams?: SearchParamsUpdater;
};

type SearchParamsUpdater = (searchParams: URLSearchParams) => void;

export type ResetPagination = (args?: ResetPaginationArgs) => void;

const getCanonicalSearchParamsKey = (
  searchParams: Pick<URLSearchParams, 'entries'>
) => {
  const entries = [...searchParams.entries()].sort(
    ([aKey, aVal], [bKey, bVal]) =>
      aKey === bKey ? aVal.localeCompare(bVal) : aKey.localeCompare(bKey)
  );

  return new URLSearchParams(entries).toString();
};

export const useListSearchParams = ({
  paginationInput,
}: UseListSearchParamsArgs) => {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const settledKey = getCanonicalSearchParamsKey(searchParams);
  const settledKeyRef = useRef(settledKey);
  settledKeyRef.current = settledKey;
  // Includes updates whose navigation has not settled, so the next one keeps them.
  const latestSearchParamsRef =
    useRef<Pick<URLSearchParams, 'toString'>>(searchParams);
  const searchParamsRef = useRef(searchParams);
  searchParamsRef.current = searchParams;
  // Canonical keys for navigations we initiated that have not settled yet, in dispatch order.
  const pendingQueueRef = useRef<string[]>([]);
  const [pendingSearchParams, setPendingSearchParams] = useState<
    URLSearchParams | undefined
  >();
  const currentSearchParams = pendingSearchParams ?? searchParams;
  const requestedPage = searchParams.get('page');
  const requestedSize = searchParams.get('size');
  const currentPaginationInput = useMemo(
    () =>
      currentSearchParams.has('page') || currentSearchParams.has('size')
        ? getPaginationSearchInput(currentSearchParams)
        : (paginationInput ?? DEFAULT_PAGE),
    [currentSearchParams, paginationInput]
  );
  const currentPaginationInputRef = useRef(currentPaginationInput);
  currentPaginationInputRef.current = currentPaginationInput;
  const page = currentPaginationInput.page ?? DEFAULT_PAGE.page;
  const size = currentPaginationInput.size ?? DEFAULT_PAGE.size;

  const setPagination = useCallback(
    ({
      page: nextPage,
      replace = false,
      size: nextSize,
      updateSearchParams,
    }: SetPaginationArgs) => {
      const nextSearchParams = new URLSearchParams(
        latestSearchParamsRef.current.toString()
      );

      updateSearchParams?.(nextSearchParams);
      nextSearchParams.set('page', String(nextPage));
      nextSearchParams.set('size', String(nextSize));

      const nextKey = getCanonicalSearchParamsKey(nextSearchParams);
      const updateSearchParamsRouterAction = replace
        ? router.replace
        : router.push;

      if (
        pendingQueueRef.current.length === 0 &&
        nextKey === settledKeyRef.current
      ) {
        return;
      }

      latestSearchParamsRef.current = nextSearchParams;
      pendingQueueRef.current = [...pendingQueueRef.current, nextKey];
      setPendingSearchParams(nextSearchParams);

      updateSearchParamsRouterAction(
        `${pathname}?${nextSearchParams.toString()}`,
        { scroll: false }
      );
    },
    [pathname, router]
  );

  useEffect(() => {
    const handlePopState = () => {
      // Clear queued navigations and pending state on Back/Forward so a coalesced
      // entry cannot swallow history updates or leave stale params when searchParams
      // does not change.
      pendingQueueRef.current = [];
      latestSearchParamsRef.current = searchParamsRef.current;
      setPendingSearchParams(undefined);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    const pendingQueue = pendingQueueRef.current;

    if (pendingQueue.length === 0) {
      latestSearchParamsRef.current = searchParams;
      setPendingSearchParams(undefined);
      return;
    }

    const matchIndex = pendingQueue.lastIndexOf(settledKey);

    if (matchIndex !== -1 && matchIndex < pendingQueue.length - 1) {
      // An earlier navigation settled while a newer update is still in flight.
      pendingQueueRef.current = pendingQueue.slice(matchIndex + 1);
      return;
    }

    // Either the latest update settled or an external navigation (Back/Forward) occurred.
    pendingQueueRef.current = [];
    latestSearchParamsRef.current = searchParams;
    setPendingSearchParams(undefined);
  }, [searchParams, settledKey]);

  useEffect(() => {
    if (pendingSearchParams) {
      return;
    }

    const hasPaginationParams =
      searchParams.has('page') || searchParams.has('size');
    const settledPagination = hasPaginationParams
      ? getPaginationSearchInput(searchParams)
      : paginationInput;
    const settledPage = settledPagination?.page ?? DEFAULT_PAGE.page;
    const settledSize = settledPagination?.size ?? DEFAULT_PAGE.size;
    const shouldReplacePage =
      requestedPage !== null && requestedPage !== String(settledPage);
    const shouldReplaceSize =
      requestedSize !== null && requestedSize !== String(settledSize);

    if (!shouldReplacePage && !shouldReplaceSize) {
      return;
    }

    const nextSearchParams = new URLSearchParams(searchParams.toString());

    if (shouldReplacePage) {
      nextSearchParams.set('page', String(settledPage));
    }

    if (shouldReplaceSize) {
      nextSearchParams.set('size', String(settledSize));
    }

    latestSearchParamsRef.current = nextSearchParams;
    pendingQueueRef.current = [getCanonicalSearchParamsKey(nextSearchParams)];
    setPendingSearchParams(nextSearchParams);
    router.replace(`${pathname}?${nextSearchParams.toString()}`, {
      scroll: false,
    });
  }, [
    paginationInput?.page,
    paginationInput?.size,
    pathname,
    pendingSearchParams,
    requestedPage,
    requestedSize,
    router,
    searchParams,
  ]);

  const resetPagination: ResetPagination = useCallback(
    ({ replace, updateSearchParams }: ResetPaginationArgs = {}) => {
      const latestSearchParams = new URLSearchParams(
        latestSearchParamsRef.current.toString()
      );
      const latestPaginationInput =
        latestSearchParams.has('page') || latestSearchParams.has('size')
          ? getPaginationSearchInput(latestSearchParams)
          : currentPaginationInputRef.current;
      const currentPage = latestPaginationInput.page ?? DEFAULT_PAGE.page;
      const currentSize = latestPaginationInput.size ?? DEFAULT_PAGE.size;

      if (currentPage === DEFAULT_PAGE.page && !updateSearchParams) {
        return;
      }

      setPagination({
        page: DEFAULT_PAGE.page,
        replace,
        size: currentSize,
        updateSearchParams,
      });
    },
    [setPagination]
  );

  return {
    page,
    paginationInput: currentPaginationInput,
    resetPagination,
    searchParams: currentSearchParams,
    setPagination,
    size,
  };
};
