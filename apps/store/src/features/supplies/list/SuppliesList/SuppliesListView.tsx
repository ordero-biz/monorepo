'use client';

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
    setPagination,
    size,
  } = usePaginationSearchParams({ paginationInput });

  const {
    clearSearch,
    searchValue,
    setSearchValue,
    submitSearch,
    submittedSearch,
  } = useListSearch({ resetPagination });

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
        filter={submittedSearch ? { search: submittedSearch } : undefined}
        pagination={pagination}
        paginationInput={currentPaginationInput}
        search={search}
      />
    </div>
  );
};
