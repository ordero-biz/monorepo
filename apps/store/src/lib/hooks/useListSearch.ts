'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ResetPagination } from '@/lib/hooks/usePaginationSearchParams';
import { getListSearch, LIST_SEARCH_PARAM } from '@/lib/utils/url';

const SEARCH_DEBOUNCE_MS = 300;

type UseListSearchArgs = {
  resetPagination: ResetPagination;
};

export const useListSearch = ({ resetPagination }: UseListSearchArgs) => {
  const searchParams = useSearchParams();
  const searchParamsSearch = getListSearch(searchParams);
  const [submittedSearch, setSubmittedSearch] = useState(searchParamsSearch);
  const [searchValue, setSearchValue] = useState(searchParamsSearch);
  const submittedSearchRef = useRef(searchParamsSearch);

  useEffect(() => {
    // The URL catching up with a submitted search must not overwrite newer typing.
    if (searchParamsSearch === submittedSearchRef.current) {
      return;
    }

    submittedSearchRef.current = searchParamsSearch;
    setSubmittedSearch(searchParamsSearch);
    setSearchValue(searchParamsSearch);
  }, [searchParamsSearch]);

  const submit = useCallback(
    (value: string) => {
      const nextSearch = value.trim();

      if (nextSearch === submittedSearchRef.current) {
        return;
      }

      submittedSearchRef.current = nextSearch;
      setSubmittedSearch(nextSearch);
      resetPagination({
        replace: true,
        updateSearchParams: (nextSearchParams) => {
          if (nextSearch) {
            nextSearchParams.set(LIST_SEARCH_PARAM, nextSearch);
            return;
          }

          nextSearchParams.delete(LIST_SEARCH_PARAM);
        },
      });
    },
    [resetPagination]
  );

  useEffect(() => {
    const timeoutId = setTimeout(() => submit(searchValue), SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timeoutId);
  }, [searchValue, submit]);

  const clearSearch = () => {
    setSearchValue('');
    submit('');
  };

  return {
    clearSearch,
    searchValue,
    setSearchValue,
    submitSearch: () => submit(searchValue),
    submittedSearch,
  };
};
