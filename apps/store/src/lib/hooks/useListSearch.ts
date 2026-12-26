'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ResetPagination } from '@/lib/hooks/usePaginationSearchParams';
import { getListSearch, LIST_SEARCH_PARAM } from '@/lib/utils/url';

const SEARCH_DEBOUNCE_MS = 300;

export type ListSearchMode = 'auto' | 'manual';

type UseListSearchArgs = {
  debounceMs?: number;
  mode?: ListSearchMode;
  resetPagination: ResetPagination;
};

export const useListSearch = ({
  debounceMs = SEARCH_DEBOUNCE_MS,
  mode = 'auto',
  resetPagination,
}: UseListSearchArgs) => {
  const searchParams = useSearchParams();
  const searchParamsSearch = getListSearch(searchParams);
  const [submittedSearch, setSubmittedSearch] = useState(searchParamsSearch);
  const [searchValue, setSearchValue] = useState(searchParamsSearch);
  const submittedSearchRef = useRef(searchParamsSearch);
  const resetPaginationRef = useRef(resetPagination);
  resetPaginationRef.current = resetPagination;

  useEffect(() => {
    // The URL catching up with a submitted search must not overwrite newer typing.
    if (searchParamsSearch === submittedSearchRef.current) {
      return;
    }

    submittedSearchRef.current = searchParamsSearch;
    setSubmittedSearch(searchParamsSearch);
    setSearchValue(searchParamsSearch);
  }, [searchParamsSearch]);

  const submit = useCallback((value: string) => {
    const nextSearch = value.trim();

    if (nextSearch === submittedSearchRef.current) {
      return;
    }

    submittedSearchRef.current = nextSearch;
    setSubmittedSearch(nextSearch);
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
    if (mode !== 'auto' || searchValue.trim() === submittedSearchRef.current) {
      return;
    }

    const timeoutId = setTimeout(() => submit(searchValue), debounceMs);

    return () => clearTimeout(timeoutId);
  }, [debounceMs, mode, searchValue, submit]);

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
