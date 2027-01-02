'use client';

import { useRef } from 'react';
import { ListAppliedFilters } from '@/lib/components/ListAppliedFilters';
import { ListSearchField } from '@/lib/components/ListSearchField';
import { PRODUCTS_LIST_MODE } from '@/lib/domain/products/constants';
import { ToggleButton } from '@/ui/index';
import { ProductsListFiltersDrawer } from './ProductsListFiltersDrawer';
import { ProductsListResultsCount } from './ProductsListResultsCount';
import type { ProductsListMode, ProductsListTableHeaderProps } from './types';

const listModeTitles = {
  [PRODUCTS_LIST_MODE.products]: 'Products',
  [PRODUCTS_LIST_MODE.variants]: 'Variants',
} as const;

const searchPlaceholders = {
  [PRODUCTS_LIST_MODE.products]: 'Search by product name',
  [PRODUCTS_LIST_MODE.variants]: 'Search by name, SKU or barcode',
} as const;

export const ProductsListTableHeader = ({
  categoryFilter,
  headingRef,
  isFiltered = false,
  isPlaceholderData = false,
  listMode,
  onListModeChange,
  resultsCount = 0,
  search,
  status,
}: ProductsListTableHeaderProps) => {
  const filtersButtonRef = useRef<HTMLButtonElement>(null);
  const isPending = status === 'pending';
  const isError = status === 'error';
  const isReady = status === 'ready';

  const handleListModeChange = (value: string[]) => {
    const nextListMode = value[0] as ProductsListMode | undefined;
    if (!nextListMode) {
      return;
    }

    onListModeChange(nextListMode);
  };

  const appliedFilters = [
    {
      id: 'category',
      label: 'Category',
      values: categoryFilter.value.map(({ id, name }) => ({
        id: String(id),
        label: name,
        onRemove: () =>
          categoryFilter.onValueChange(
            categoryFilter.value.filter((category) => category.id !== id)
          ),
      })),
    },
  ];

  return (
    <div className="flex w-full flex-col gap-[var(--space-2)]">
      <div className="flex w-full flex-wrap items-center justify-between gap-[var(--space-2)]">
        <div className="flex items-center gap-[var(--space-1)]">
          <h2
            className="rounded-[var(--radius-0-5)] text-[length:var(--subtitle1-size-desktop)] leading-[var(--subtitle1-line-height-desktop)] font-[var(--subtitle1-weight)] [font-family:var(--subtitle1-family)] outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            ref={headingRef}
            tabIndex={-1}
          >
            {listModeTitles[listMode]}
          </h2>
          {isReady && (
            <ProductsListResultsCount
              isFiltered={isFiltered}
              isLoading={isPlaceholderData}
              resultsCount={resultsCount}
            />
          )}
        </div>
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
      </div>
      {!isError && (
        <div className="flex w-full items-center gap-[var(--space-1)]">
          <div className="min-w-0 flex-1">
            <ListSearchField
              aria-label="Search products"
              disabled={isPending}
              isLoading={isPlaceholderData}
              onClear={search.onClear}
              onSubmit={search.onSubmit}
              onValueChange={search.onValueChange}
              placeholder={searchPlaceholders[listMode]}
              value={search.value}
            />
          </div>
          <ProductsListFiltersDrawer
            categoryFilter={categoryFilter}
            disabled={isPending}
            resultsCount={
              isReady && !isPlaceholderData ? resultsCount : undefined
            }
            triggerRef={filtersButtonRef}
          />
        </div>
      )}
      {!isPending && (
        <ListAppliedFilters
          filters={appliedFilters}
          focusTargetRef={isError ? headingRef : filtersButtonRef}
          onClear={() => categoryFilter.onValueChange([])}
        />
      )}
    </div>
  );
};
