'use client';

import { ListSearchField } from '@/lib/components/ListSearchField';
import { PRODUCTS_LIST_MODE } from '@/lib/domain/products/constants';
import { useListSearch } from '@/lib/hooks/useListSearch';
import { usePaginationSearchParams } from '@/lib/hooks/usePaginationSearchParams';
import { useProductsListMode } from './hooks/useProductsListMode';
import { ProductsList } from './ProductsList';
import { ProductsListHeader } from './ProductsListHeader';
import type { ProductsListViewProps } from './types';

const searchPlaceholders = {
  [PRODUCTS_LIST_MODE.productVariants]: 'Search by name, SKU or barcode',
  [PRODUCTS_LIST_MODE.productGroups]: 'Search by product name',
} as const;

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
  const { clearSearch, search, searchValue, setSearchValue, submitSearch } =
    useListSearch({ resetPagination });

  const pagination = {
    page,
    setPagination,
    size,
  };

  return (
    <div className="flex flex-col gap-[var(--space-2)]">
      <ProductsListHeader listMode={listMode} onListModeChange={setListMode} />
      <ProductsList
        filter={search ? { search } : undefined}
        header={
          <ListSearchField
            aria-label="Search products"
            onClear={clearSearch}
            onSubmit={submitSearch}
            onValueChange={setSearchValue}
            placeholder={searchPlaceholders[listMode]}
            value={searchValue}
          />
        }
        listMode={listMode}
        pagination={pagination}
        paginationInput={currentPaginationInput}
      />
    </div>
  );
};
