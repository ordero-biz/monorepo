'use client';

import { X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { CategoriesAsyncCombobox } from '@/features/categories';
import { ListAppliedFilters } from '@/lib/components/ListAppliedFilters';
import {
  ListFiltersDrawer,
  ListFiltersSection,
} from '@/lib/components/ListFiltersDrawer';
import { ListSearchField } from '@/lib/components/ListSearchField';
import { PRODUCTS_LIST_MODE } from '@/lib/domain/products/constants';
import { useProductGroupsQuery } from '@/lib/hooks/products/useProductGroupsQuery';
import { useProductVariantsQuery } from '@/lib/hooks/products/useProductVariantsQuery';
import { useControlledTablePagination } from '@/lib/hooks/useTablePagination';
import {
  Button,
  Card,
  DataTable,
  IconButton,
  ToggleButton,
  Typography,
} from '@/ui/index';
import { productGroupColumns, productVariantColumns } from './columns';
import { ProductsListResultsCount } from './ProductsListResultsCount';
import type { ProductsListMode, ProductsListProps } from './types';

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

const listModeTitles = {
  [PRODUCTS_LIST_MODE.products]: 'Products',
  [PRODUCTS_LIST_MODE.variants]: 'Variants',
} as const;

const tableAriaLabels = {
  [PRODUCTS_LIST_MODE.products]: 'Products list',
  [PRODUCTS_LIST_MODE.variants]: 'Variants list',
} as const;

const searchPlaceholders = {
  [PRODUCTS_LIST_MODE.products]: 'Search by product name',
  [PRODUCTS_LIST_MODE.variants]: 'Search by name, SKU or barcode',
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
  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const restoreHeadingFocusRef = useRef(false);
  const categoryInputRef = useRef<HTMLInputElement>(null);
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

  const handleListModeChange = (value: string[]) => {
    const nextListMode = value[0] as ProductsListMode | undefined;
    if (!nextListMode) {
      return;
    }

    onListModeChange(nextListMode);
  };

  const listModeToggle = (
    <ToggleButton.Group
      aria-label="Product list mode"
      onValueChange={handleListModeChange}
      orientation="horizontal"
      size="s"
      value={[listMode]}
    >
      <ToggleButton.Item value={PRODUCTS_LIST_MODE.variants}>
        Variants
      </ToggleButton.Item>
      <ToggleButton.Item value={PRODUCTS_LIST_MODE.products}>
        Products
      </ToggleButton.Item>
    </ToggleButton.Group>
  );

  const searchField = (
    <ListSearchField
      aria-label="Search products"
      disabled={selectedProductListQuery.isPending}
      isLoading={selectedProductListQuery.isPlaceholderData}
      onClear={search.onClear}
      onSubmit={search.onSubmit}
      onValueChange={search.onValueChange}
      placeholder={searchPlaceholders[listMode]}
      value={search.value}
    />
  );

  const filtersDrawer = (
    <ListFiltersDrawer
      activeCount={categoryFilter.value ? 1 : 0}
      disabled={selectedProductListQuery.isPending}
      onReset={() => categoryFilter.onValueChange(null)}
      resultsCount={
        selectedProductListQuery.isPlaceholderData
          ? undefined
          : selectedProductListQuery.data?.page.totalElements
      }
      triggerRef={filtersButtonRef}
    >
      <ListFiltersSection title="Category">
        <CategoriesAsyncCombobox
          aria-label="Category"
          endAdornment={
            categoryFilter.value ? (
              <IconButton
                aria-label="Clear category"
                color="inherit"
                onClick={(event) => {
                  event.stopPropagation();
                  categoryFilter.onValueChange(null);
                  categoryInputRef.current?.focus();
                }}
                onPointerDown={(event) => event.stopPropagation()}
                size="xs"
                type="button"
                variant="text"
              >
                <X aria-hidden="true" />
              </IconButton>
            ) : undefined
          }
          helperText="Subcategories are included"
          onValueChange={categoryFilter.onValueChange}
          placeholder="All categories"
          ref={categoryInputRef}
          size="s"
          value={categoryFilter.value}
        />
      </ListFiltersSection>
    </ListFiltersDrawer>
  );

  const getAppliedFiltersList = (onRemove: () => void) => [
    {
      id: 'category',
      label: 'Category',
      values: categoryFilter.value
        ? [
            {
              id: String(categoryFilter.value.id),
              label: categoryFilter.value.name,
              onRemove,
            },
          ]
        : [],
    },
  ];

  const clearCategory = () => categoryFilter.onValueChange(null);

  const clearCategoryFromError = () => {
    // Keep focus on the heading when clearing exits the error card and unmounts Retry.
    restoreHeadingFocusRef.current = true;
    clearCategory();
  };

  const heading = (
    <h2
      className="rounded-[var(--radius-0-5)] text-[length:var(--subtitle1-size-desktop)] leading-[var(--subtitle1-line-height-desktop)] font-[var(--subtitle1-weight)] [font-family:var(--subtitle1-family)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      ref={headingRef}
      tabIndex={-1}
    >
      {listModeTitles[listMode]}
    </h2>
  );

  const toolbar = (
    <div className="flex w-full items-center gap-[var(--space-1)]">
      <div className="min-w-0 flex-1">{searchField}</div>
      {filtersDrawer}
    </div>
  );

  if (selectedProductListQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <div className="flex w-full flex-col gap-[var(--space-2)]">
            <div className="flex w-full flex-wrap items-center justify-between gap-[var(--space-2)]">
              <div className="flex items-center gap-[var(--space-1)]">
                {heading}
              </div>
              {listModeToggle}
            </div>
            {toolbar}
          </div>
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
          <div className="flex w-full flex-col gap-[var(--space-2)]">
            <div className="flex w-full flex-wrap items-center justify-between gap-[var(--space-2)]">
              <div className="flex items-center gap-[var(--space-1)]">
                {heading}
              </div>
              {listModeToggle}
            </div>
            <ListAppliedFilters
              filters={getAppliedFiltersList(clearCategoryFromError)}
              focusTargetRef={headingRef}
              onClear={clearCategoryFromError}
            />
          </div>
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
  const isLoading = selectedProductListQuery.isPlaceholderData;
  const resultsCount = selectedProductListQuery.data?.page.totalElements ?? 0;

  const tableHeader = (
    <div className="flex w-full flex-col gap-[var(--space-2)]">
      <div className="flex w-full flex-wrap items-center justify-between gap-[var(--space-2)]">
        <div className="flex items-center gap-[var(--space-1)]">
          {heading}
          <ProductsListResultsCount
            isFiltered={isFiltered}
            isLoading={isLoading}
            resultsCount={resultsCount}
          />
        </div>
        {listModeToggle}
      </div>
      {toolbar}
      <ListAppliedFilters
        filters={getAppliedFiltersList(clearCategory)}
        focusTargetRef={filtersButtonRef}
        onClear={clearCategory}
      />
    </div>
  );

  return (
    <>
      {isVariantsMode ? (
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
      )}
    </>
  );
};
