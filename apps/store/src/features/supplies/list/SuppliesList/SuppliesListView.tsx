'use client';

import { getSuppliesListFilter } from '@/lib/domain/supplies/url';
import { useListSearch } from '@/lib/hooks/useListSearch';
import { usePaginationSearchParams } from '@/lib/hooks/usePaginationSearchParams';
import { SuppliesList } from './SuppliesList';
import { SuppliesListHeader } from './SuppliesListHeader';
import type { SuppliesListViewProps } from './types';

export const SuppliesListView = ({
  paginationInput,
}: SuppliesListViewProps) => {
  const {
    page,
    paginationInput: currentPaginationInput,
    resetPagination,
    searchParams,
    setPagination,
    size,
  } = usePaginationSearchParams({ paginationInput });

  const { clearSearch, searchValue, setSearchValue, submitSearch } =
    useListSearch({ resetPagination, searchParams });

  const pagination = {
    page,
    setPagination,
    size,
  };

  const search = {
    onClear: clearSearch,
    onSubmit: submitSearch,
    onValueChange: setSearchValue,
    value: searchValue,
  };

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <SuppliesListHeader />
      <SuppliesList
        filter={getSuppliesListFilter(searchParams)}
        pagination={pagination}
        paginationInput={currentPaginationInput}
        search={search}
      />
    </div>
  );
};
