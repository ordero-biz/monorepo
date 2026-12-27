'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { ResetPagination } from '@/lib/hooks/usePaginationSearchParams';
import {
  getListSearch,
  LIST_SEARCH_PARAM,
  type SearchParamsLike,
} from '@/lib/utils/url';

const SEARCH_DEBOUNCE_MS = 300;

export type ListSearchMode = 'auto' | 'manual';

type UseListSearchArgs = {
  debounceMs?: number;
  mode?: ListSearchMode;
  resetPagination: ResetPagination;
  searchParams: SearchParamsLike;
};

export const useListSearch = ({
  debounceMs = SEARCH_DEBOUNCE_MS,
  mode = 'auto',
  resetPagination,
  searchParams,
}: UseListSearchArgs) => {
  const submittedSearch = getListSearch(searchParams);
  const [searchValue, setSearchValue] = useState(submittedSearch);
  const lastSyncedSearchRef = useRef(submittedSearch);
  const submittedSearchRef = useRef(submittedSearch);
  submittedSearchRef.current = submittedSearch;
  const resetPaginationRef = useRef(resetPagination);
  resetPaginationRef.current = resetPagination;

  useEffect(() => {
    // Only sync the input when the URL search actually changed externally,
    // so newer typing is preserved while a submitted search settles.
    if (submittedSearch === lastSyncedSearchRef.current) {
      return;
    }

    lastSyncedSearchRef.current = submittedSearch;
    setSearchValue(submittedSearch);
  }, [submittedSearch]);

  const submit = useCallback((value: string) => {
    const nextSearch = value.trim();

    if (nextSearch === submittedSearchRef.current) {
      return;
    }

    lastSyncedSearchRef.current = nextSearch;
    submittedSearchRef.current = nextSearch;
    resetPaginationRef.current({
      replace: true,
      updateSearchParams: (nextSearchParams) => {
        if (nextSearch) {
          nextSearchParams.set(LIST_SEARCH_PARAM, nextSearch);
          return;
        }

        nextSearchParams.delete(LIST_SEARCH_PARAM);
      },
    });
  }, []);

  useEffect(() => {
    if (mode !== 'auto' || searchValue.trim() === submittedSearch) {
      return;
    }

    const timeoutId = setTimeout(() => submit(searchValue), debounceMs);

    return () => clearTimeout(timeoutId);
  }, [debounceMs, mode, searchValue, submit, submittedSearch]);

  const clearSearch = () => {
    setSearchValue('');
    submit('');
  };

  return {
    clearSearch,
    hasPendingSearch: searchValue.trim() !== submittedSearch,
    searchValue,
    setSearchValue,
    submitSearch: () => submit(searchValue),
    submittedSearch,
  };
};
