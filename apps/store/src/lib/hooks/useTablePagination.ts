'use client';

import type { TablePaginationProps } from '@ordero/ui';
import { useEffect } from 'react';
import type { PageMetadata } from '@/lib/server/types';
import { PAGE_SIZE_OPTIONS, type PaginationSearchInput } from '@/lib/utils/url';
import { useListSearchParams } from './useListSearchParams';

type UseTablePaginationArgs = {
  pageMetadata?: PageMetadata;
  paginationInput?: PaginationSearchInput;
};

type SetTablePaginationArgs = {
  page: number;
  replace?: boolean;
  size: number;
};

export type TablePaginationController = {
  page: number;
  setPagination: (args: SetTablePaginationArgs) => void;
  size: number;
};

type UseTablePaginationResult = Pick<
  TablePaginationProps,
  | 'count'
  | 'onPageChange'
  | 'onRowsPerPageChange'
  | 'page'
  | 'rowsPerPage'
  | 'rowsPerPageOptions'
>;

type GetTablePaginationArgs = {
  pageMetadata?: PageMetadata;
  pagination: TablePaginationController;
};

type UseControlledTablePaginationArgs = GetTablePaginationArgs & {
  /** Skip out-of-range page correction while previous query data is displayed. */
  isPlaceholderData?: boolean;
};

export const getTablePagination = ({
  pageMetadata,
  pagination,
}: GetTablePaginationArgs): UseTablePaginationResult => ({
  count: pageMetadata?.totalElements ?? 0,
  onPageChange: (nextPage) => {
    pagination.setPagination({
      page: nextPage + 1,
      size: pagination.size,
    });
  },
  onRowsPerPageChange: (nextRowsPerPage) => {
    pagination.setPagination({
      page: 1,
      size: nextRowsPerPage,
    });
  },
  page: Math.max(0, pagination.page - 1),
  rowsPerPage: pagination.size,
  rowsPerPageOptions: PAGE_SIZE_OPTIONS,
});

const useTablePageCorrection = ({
  pageMetadata,
  pagination: { page, setPagination, size },
}: GetTablePaginationArgs) => {
  useEffect(() => {
    // A navigation can update the URL before the matching response arrives.
    if (
      !pageMetadata ||
      pageMetadata.number !== page - 1 ||
      pageMetadata.size !== size
    ) {
      return;
    }

    const lastPage = Math.max(1, pageMetadata.totalPages);

    if (page > lastPage) {
      setPagination({ page: lastPage, replace: true, size });
    }
  }, [page, pageMetadata, setPagination, size]);
};

export const useControlledTablePagination = ({
  isPlaceholderData = false,
  pageMetadata,
  pagination,
}: UseControlledTablePaginationArgs): UseTablePaginationResult => {
  useTablePageCorrection({
    pageMetadata: isPlaceholderData ? undefined : pageMetadata,
    pagination,
  });

  return getTablePagination({ pageMetadata, pagination });
};

export const useTablePagination = ({
  pageMetadata,
  paginationInput,
}: UseTablePaginationArgs): UseTablePaginationResult => {
  const { page, setPagination, size } = useListSearchParams({
    paginationInput,
  });

  return useControlledTablePagination({
    pageMetadata,
    pagination: { page, setPagination, size },
  });
};
