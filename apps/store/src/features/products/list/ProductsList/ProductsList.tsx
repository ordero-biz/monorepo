'use client';

import { ListSearchField } from '@/lib/components/ListSearchField';
import { PRODUCTS_LIST_MODE } from '@/lib/domain/products/constants';
import { useProductGroupsQuery } from '@/lib/hooks/products/useProductGroupsQuery';
import { useProductVariantsQuery } from '@/lib/hooks/products/useProductVariantsQuery';
import { getTablePagination } from '@/lib/hooks/useTablePagination';
import {
  Button,
  Card,
  DataTable,
  ToggleButton,
  Typography,
} from '@/ui/index';
import { productGroupColumns, productVariantColumns } from './columns';
import { ProductsListResultsCount } from './ProductsListResultsCount';
import type { ProductsListMode, ProductsListProps } from './types';

const emptyMessages = {
  default: 'No products found.',
  search: 'No products match your search.',
} as const;

const listModeTitles = {
  [PRODUCTS_LIST_MODE.productVariants]: 'Product Variants',
  [PRODUCTS_LIST_MODE.productGroups]: 'Product Groups',
} as const;

const searchPlaceholders = {
  [PRODUCTS_LIST_MODE.productVariants]: 'Search by name, SKU or barcode',
  [PRODUCTS_LIST_MODE.productGroups]: 'Search by product name',
} as const;

export const ProductsList = ({
  filter,
  listMode,
  onListModeChange,
  pagination,
  paginationInput,
  search,
}: ProductsListProps) => {
  const isProductVariantsMode = listMode === PRODUCTS_LIST_MODE.productVariants;

  const productVariantsQuery = useProductVariantsQuery(
    paginationInput,
    filter,
    {
      enabled: isProductVariantsMode,
    }
  );

  const productGroupsQuery = useProductGroupsQuery(paginationInput, filter, {
    enabled: !isProductVariantsMode,
  });

  const selectedProductListQuery = isProductVariantsMode
    ? productVariantsQuery
    : productGroupsQuery;

  const tablePagination = getTablePagination({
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
      <ToggleButton.Item value={PRODUCTS_LIST_MODE.productVariants}>
        Product Variants
      </ToggleButton.Item>
      <ToggleButton.Item value={PRODUCTS_LIST_MODE.productGroups}>
        Product Groups
      </ToggleButton.Item>
    </ToggleButton.Group>
  );

  const searchField = (
    <ListSearchField
      aria-label="Search products"
      disabled={selectedProductListQuery.isPending}
      onClear={search.onClear}
      onSubmit={search.onSubmit}
      onValueChange={search.onValueChange}
      placeholder={searchPlaceholders[listMode]}
      value={search.value}
    />
  );

  if (selectedProductListQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <div className="flex w-full flex-col gap-[var(--space-2)]">
            <div className="flex w-full flex-wrap items-center justify-between gap-[var(--space-2)]">
              <div className="flex items-center gap-[var(--space-1)]">
                <h2 className="text-[length:var(--subtitle1-size-desktop)] leading-[var(--subtitle1-line-height-desktop)] font-[var(--subtitle1-weight)] [font-family:var(--subtitle1-family)]">
                  {listModeTitles[listMode]}
                </h2>
              </div>
              {listModeToggle}
            </div>
            {searchField}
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
          <div className="flex w-full flex-wrap items-center justify-between gap-[var(--space-2)]">
            <div className="flex items-center gap-[var(--space-1)]">
              <h2 className="text-[length:var(--subtitle1-size-desktop)] leading-[var(--subtitle1-line-height-desktop)] font-[var(--subtitle1-weight)] [font-family:var(--subtitle1-family)]">
                {listModeTitles[listMode]}
              </h2>
            </div>
            {listModeToggle}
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

  const emptyMessage = filter ? emptyMessages.search : emptyMessages.default;

  const isFiltered = Boolean(filter);
  const resultsCount = selectedProductListQuery.isPlaceholderData
    ? undefined
    : selectedProductListQuery.data?.page.totalElements ?? 0;

  const tableHeader = (
    <div className="flex w-full flex-col gap-[var(--space-2)]">
      <div className="flex w-full flex-wrap items-center justify-between gap-[var(--space-2)]">
        <div className="flex items-center gap-[var(--space-1)]">
          <h2 className="text-[length:var(--subtitle1-size-desktop)] leading-[var(--subtitle1-line-height-desktop)] font-[var(--subtitle1-weight)] [font-family:var(--subtitle1-family)]">
            {listModeTitles[listMode]}
          </h2>
          <ProductsListResultsCount
            isFiltered={isFiltered}
            resultsCount={resultsCount}
          />
        </div>
        {listModeToggle}
      </div>
      {searchField}
    </div>
  );

  return (
    <>
      {isProductVariantsMode ? (
        <DataTable
          ariaLabel="Products list"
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
          ariaLabel="Products list"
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
