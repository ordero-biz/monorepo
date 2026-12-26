'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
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

type UsePaginationSearchParamsArgs = {
  paginationInput?: PaginationSearchInput;
};

type ResetPaginationArgs = {
  replace?: boolean;
  updateSearchParams?: SearchParamsUpdater;
};

type SearchParamsUpdater = (searchParams: URLSearchParams) => void;

export type ResetPagination = (args?: ResetPaginationArgs) => void;

export const usePaginationSearchParams = ({
  paginationInput,
}: UsePaginationSearchParamsArgs) => {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  // Includes updates whose navigation has not settled, so the next one keeps them.
  const latestSearchParamsRef =
    useRef<Pick<URLSearchParams, 'toString'>>(searchParams);
  const requestedPage = searchParams.get('page');
  const searchPaginationInput = useMemo(
    () =>
      searchParams.has('page') || searchParams.has('size')
        ? getPaginationSearchInput(searchParams)
        : (paginationInput ?? DEFAULT_PAGE),
    [paginationInput, searchParams]
  );
  const [pendingPaginationInput, setPendingPaginationInput] = useState<
    PaginationSearchInput | undefined
  >();
  const currentPaginationInput =
    pendingPaginationInput ?? searchPaginationInput;
  const page = currentPaginationInput.page ?? DEFAULT_PAGE.page;
  const size = currentPaginationInput.size ?? DEFAULT_PAGE.size;
  const setPagination = ({
    page: nextPage,
    replace = false,
    size: nextSize,
    updateSearchParams,
  }: SetPaginationArgs) => {
    const nextSearchParams = new URLSearchParams(
      latestSearchParamsRef.current.toString()
    );

    const updateSearchParamsRouterAction = replace
      ? router.replace
      : router.push;

    updateSearchParams?.(nextSearchParams);
    setPendingPaginationInput({
      ...currentPaginationInput,
      page: nextPage,
      size: nextSize,
    });
    nextSearchParams.set('page', String(nextPage));
    nextSearchParams.set('size', String(nextSize));
    latestSearchParamsRef.current = nextSearchParams;
    updateSearchParamsRouterAction(
      `${pathname}?${nextSearchParams.toString()}`,
      { scroll: false }
    );
  };

  useEffect(() => {
    latestSearchParamsRef.current = searchParams;
  }, [searchParams]);

  useEffect(() => {
    if (
      pendingPaginationInput?.page === searchPaginationInput.page &&
      pendingPaginationInput?.size === searchPaginationInput.size
    ) {
      setPendingPaginationInput(undefined);
    }
  }, [pendingPaginationInput, searchPaginationInput]);

  useEffect(() => {
    if (
      requestedPage === null ||
      requestedPage === String(searchPaginationInput.page)
    ) {
      return;
    }

    const nextSearchParams = new URLSearchParams(searchParams.toString());

    nextSearchParams.set('page', String(searchPaginationInput.page));
    router.replace(`${pathname}?${nextSearchParams.toString()}`, {
      scroll: false,
    });
  }, [
    pathname,
    requestedPage,
    router,
    searchPaginationInput.page,
    searchParams,
  ]);

  const resetPagination: ResetPagination = ({
    replace,
    updateSearchParams,
  }: ResetPaginationArgs = {}) => {
    if (page === DEFAULT_PAGE.page && !updateSearchParams) {
      return;
    }

    setPagination({
      page: DEFAULT_PAGE.page,
      replace,
      size,
      updateSearchParams,
    });
  };

  return {
    page,
    paginationInput: currentPaginationInput,
    resetPagination,
    setPagination,
    size,
  };
};
