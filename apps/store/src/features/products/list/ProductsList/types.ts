import type { ReactNode } from 'react';
import type { PRODUCTS_LIST_MODE } from '@/lib/domain/products/constants';
import type { ProductsListFilter } from '@/lib/domain/products/types';
import type { TablePaginationController } from '@/lib/hooks/useTablePagination';
import type { PaginationSearchInput } from '@/lib/utils/url';

export type ProductsListMode =
  (typeof PRODUCTS_LIST_MODE)[keyof typeof PRODUCTS_LIST_MODE];

export type ProductsListHeaderProps = {
  listMode: ProductsListMode;
  onListModeChange: (listMode: ProductsListMode) => void;
};

export type ProductsListProps = {
  filter?: ProductsListFilter;
  header: ReactNode;
  listMode: ProductsListMode;
  pagination: TablePaginationController;
  paginationInput?: PaginationSearchInput;
};

export type ProductsListSearchStatusProps = {
  isFiltered: boolean;
  /** Undefined while previous results are still shown. */
  resultsCount?: number;
};

export type ProductsListViewProps = {
  paginationInput?: PaginationSearchInput;
};
