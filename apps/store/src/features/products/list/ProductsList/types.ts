import type { CategorySelection } from '@/lib/domain/categories/types';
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

export type ProductsListSearchProps = {
  onClear: () => void;
  onSubmit: () => void;
  onValueChange: (value: string) => void;
  value: string;
};

export type ProductsListCategoryFilterProps = {
  onValueChange: (category: CategorySelection | null) => void;
  value: CategorySelection | null;
};

export type ProductsListProps = {
  categoryFilter: ProductsListCategoryFilterProps;
  filter?: ProductsListFilter;
  listMode: ProductsListMode;
  onListModeChange: (listMode: ProductsListMode) => void;
  pagination: TablePaginationController;
  paginationInput?: PaginationSearchInput;
  search: ProductsListSearchProps;
};

export type ProductsListResultsCountProps = {
  isFiltered: boolean;
  /** Undefined while previous results are still shown. */
  resultsCount: number | undefined;
};

export type ProductsListViewProps = {
  paginationInput?: PaginationSearchInput;
};
