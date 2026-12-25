'use client';

import { useListSearch } from '@/lib/hooks/useListSearch';
import { usePaginationSearchParams } from '@/lib/hooks/usePaginationSearchParams';
import { useProductsListCategory } from './hooks/useProductsListCategory';
import { useProductsListMode } from './hooks/useProductsListMode';
import { ProductsList } from './ProductsList';
import { ProductsListHeader } from './ProductsListHeader';
import type { ProductsListViewProps } from './types';

export const ProductsListView = ({
  paginationInput,
}: ProductsListViewProps) => {
  const {
    page,
    paginationInput: currentPaginationInput,
    resetPagination,
    setPagination,
    size,
  } = usePaginationSearchParams({ paginationInput });

  const { listMode, setListMode } = useProductsListMode({ resetPagination });
  const { category, setCategory } = useProductsListCategory({
    resetPagination,
  });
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

  const categoryFilter = {
    onValueChange: setCategory,
    value: category,
  };

  const filter =
    category || submittedSearch
      ? {
          ...(category ? { categoryId: category.id } : {}),
          ...(submittedSearch ? { search: submittedSearch } : {}),
        }
      : undefined;

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <ProductsListHeader />
      <ProductsList
        categoryFilter={categoryFilter}
        filter={filter}
        listMode={listMode}
        onListModeChange={setListMode}
        pagination={pagination}
        paginationInput={currentPaginationInput}
        search={search}
      />
    </div>
  );
};
