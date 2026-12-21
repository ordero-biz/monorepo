import type { SuppliesListFilter } from '@/lib/domain/supplies/types';
import type { TablePaginationController } from '@/lib/hooks/useTablePagination';
import type { PaginationSearchInput } from '@/lib/utils/url';

export type SuppliesListSearchProps = {
  onClear: () => void;
  onSubmit: () => void;
  onValueChange: (value: string) => void;
  value: string;
};

export type SuppliesListProps = {
  filter?: SuppliesListFilter;
  pagination: TablePaginationController;
  paginationInput?: PaginationSearchInput;
  search: SuppliesListSearchProps;
};

export type SuppliesListResultsCountProps = {
  isFiltered: boolean;
  /** Undefined while previous results are still shown. */
  resultsCount: number | undefined;
};

export type SuppliesListViewProps = {
  paginationInput?: PaginationSearchInput;
};
