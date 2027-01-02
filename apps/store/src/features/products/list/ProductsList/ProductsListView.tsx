'use client';

import { getProductsListFilter } from '@/lib/domain/products/url';
import { useListSearch } from '@/lib/hooks/useListSearch';
import { useListSearchParams } from '@/lib/hooks/useListSearchParams';
import { useProductsListCategories } from './hooks/useProductsListCategories';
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
    searchParams,
    setPagination,
    size,
  } = useListSearchParams({ paginationInput });

  const { listMode, setListMode } = useProductsListMode({
    resetPagination,
    searchParams,
  });
  const { categories, setCategories } = useProductsListCategories({
    resetPagination,
    searchParams,
  });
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

  const categoryFilter = {
    onValueChange: setCategories,
    value: categories,
  };

  const filter = getProductsListFilter(searchParams);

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
