'use client';

import { useEffect, useRef } from 'react';
import { PRODUCTS_LIST_MODE } from '@/lib/domain/products/constants';
import { useProductGroupsQuery } from '@/lib/hooks/products/useProductGroupsQuery';
import { useProductVariantsQuery } from '@/lib/hooks/products/useProductVariantsQuery';
import { useControlledTablePagination } from '@/lib/hooks/useTablePagination';
import { Button, Card, DataTable, Typography } from '@/ui/index';
import { productGroupColumns, productVariantColumns } from './columns';
import { ProductsListTableHeader } from './ProductsListTableHeader';
import type { ProductsListProps } from './types';

const emptyMessages = {
  [PRODUCTS_LIST_MODE.products]: {
    default: 'No products found.',
    filters: 'No products match these filters.',
    search:
      'No products match your search. Searching by SKU or barcode? Switch to Variants.',
  },
  [PRODUCTS_LIST_MODE.variants]: {
    default: 'No variants found.',
    filters: 'No variants match these filters.',
    search: 'No variants match your search.',
  },
} as const;

const tableAriaLabels = {
  [PRODUCTS_LIST_MODE.products]: 'Products list',
  [PRODUCTS_LIST_MODE.variants]: 'Variants list',
} as const;

export const ProductsList = ({
  categoryFilter,
  filter,
  listMode,
  onListModeChange,
  pagination,
  paginationInput,
  search,
}: ProductsListProps) => {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const restoreHeadingFocusRef = useRef(false);
  const isVariantsMode = listMode === PRODUCTS_LIST_MODE.variants;

  const productVariantsQuery = useProductVariantsQuery(
    paginationInput,
    filter,
    {
      enabled: isVariantsMode,
    }
  );

  const productGroupsQuery = useProductGroupsQuery(paginationInput, filter, {
    enabled: !isVariantsMode,
  });

  const selectedProductListQuery = isVariantsMode
    ? productVariantsQuery
    : productGroupsQuery;

  useEffect(() => {
    if (
      !restoreHeadingFocusRef.current ||
      selectedProductListQuery.status === 'pending'
    ) {
      return;
    }

    restoreHeadingFocusRef.current = false;

    // Avoid stealing focus if the user moved elsewhere while loading.
    if (document.activeElement === document.body) {
      headingRef.current?.focus();
    }
  }, [selectedProductListQuery.status]);

  const tablePagination = useControlledTablePagination({
    isPlaceholderData: selectedProductListQuery.isPlaceholderData,
    pageMetadata: selectedProductListQuery.data?.page,
    pagination,
  });

  const clearCategory = () => categoryFilter.onValueChange(null);

  const clearCategoryFromError = () => {
    // Keep focus on the heading when clearing exits the error card and unmounts Retry.
    restoreHeadingFocusRef.current = true;
    clearCategory();
  };

  if (selectedProductListQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <ProductsListTableHeader
            categoryFilter={categoryFilter}
            headingRef={headingRef}
            listMode={listMode}
            onClearCategory={clearCategory}
            onListModeChange={onListModeChange}
            search={search}
            status="pending"
          />
        </Card.Content>
        <Card.Content>
          <Typography color="text-secondary" variant="body2">
            Loading products...
          </Typography>
        </Card.Content>
      </Card.Root>
    );
  }

  if (selectedProductListQuery.isError) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <ProductsListTableHeader
            categoryFilter={categoryFilter}
            headingRef={headingRef}
            listMode={listMode}
            onClearCategory={clearCategoryFromError}
            onListModeChange={onListModeChange}
            search={search}
            status="error"
          />
        </Card.Content>
        <Card.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Typography variant="body2">
              We couldn&apos;t load your products right now.
            </Typography>
            <div>
              <Button
                color="inherit"
                onClick={() => selectedProductListQuery.refetch()}
                size="s"
                type="button"
              >
                Retry
              </Button>
            </div>
          </div>
        </Card.Content>
      </Card.Root>
    );
  }

  const getEmptyMessage = () => {
    if (filter?.search && listMode === PRODUCTS_LIST_MODE.products) {
      return emptyMessages[listMode].search;
    }

    if (filter?.categoryId) {
      return emptyMessages[listMode].filters;
    }

    return filter?.search
      ? emptyMessages[listMode].search
      : emptyMessages[listMode].default;
  };

  const emptyMessage = getEmptyMessage();
  const isFiltered = Boolean(filter);
  const isPlaceholderData = selectedProductListQuery.isPlaceholderData;
  const resultsCount = selectedProductListQuery.data?.page.totalElements ?? 0;

  const tableHeader = (
    <ProductsListTableHeader
      categoryFilter={categoryFilter}
      headingRef={headingRef}
      isFiltered={isFiltered}
      isPlaceholderData={isPlaceholderData}
      listMode={listMode}
      onClearCategory={clearCategory}
      onListModeChange={onListModeChange}
      resultsCount={resultsCount}
      search={search}
      status="ready"
    />
  );

  return isVariantsMode ? (
    <DataTable
      ariaLabel={tableAriaLabels[listMode]}
      columns={productVariantColumns}
      data={productVariantsQuery.data?.content ?? []}
      emptyMessage={emptyMessage}
      getRowId={(row) => String(row.id)}
      header={tableHeader}
      manualPagination
      pagination={tablePagination}
    />
  ) : (
    <DataTable
      ariaLabel={tableAriaLabels[listMode]}
      columns={productGroupColumns}
      data={productGroupsQuery.data?.content ?? []}
      emptyMessage={emptyMessage}
      getRowId={(row) => String(row.id)}
      header={tableHeader}
      manualPagination
      pagination={tablePagination}
    />
  );
};
