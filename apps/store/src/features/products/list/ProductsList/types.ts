import type { RefObject } from 'react';
import type { CategorySelection } from '@/lib/domain/categories/types';
import type { PRODUCTS_LIST_MODE } from '@/lib/domain/products/constants';
import type { ProductsListFilter } from '@/lib/domain/products/types';
import type { TablePaginationController } from '@/lib/hooks/useTablePagination';
import type { PaginationSearchInput } from '@/lib/utils/url';

export type ProductsListMode =
  (typeof PRODUCTS_LIST_MODE)[keyof typeof PRODUCTS_LIST_MODE];

export type ProductsListStatus = 'error' | 'pending' | 'ready';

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

export type ProductsListCategoryFilterValue = Pick<
  CategorySelection,
  'id' | 'name'
> & {
  status?: CategorySelection['status'];
};

export type ProductsListCategoryFilterProps = {
  onValueChange: (category: CategorySelection | null) => void;
  value: ProductsListCategoryFilterValue | null;
};

export type ProductsListFiltersDrawerProps = {
  categoryFilter: ProductsListCategoryFilterProps;
  disabled: boolean;
  resultsCount?: number;
  triggerRef: RefObject<HTMLButtonElement | null>;
};

export type ProductsListTableHeaderProps = {
  categoryFilter: ProductsListCategoryFilterProps;
  headingRef: RefObject<HTMLHeadingElement | null>;
  isFiltered?: boolean;
  isPlaceholderData?: boolean;
  listMode: ProductsListMode;
  onClearCategory: () => void;
  onListModeChange: (listMode: ProductsListMode) => void;
  resultsCount?: number;
  search: ProductsListSearchProps;
  status: ProductsListStatus;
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
  isLoading: boolean;
  resultsCount: number;
};

export type ProductsListViewProps = {
  paginationInput?: PaginationSearchInput;
};
