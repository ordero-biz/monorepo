import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { ProductsListView } from '@/features/products';
import { PRODUCTS_LIST_MODE } from '@/lib/domain/products/constants';
import {
  getProductsListFilter,
  getProductsListMode,
} from '@/lib/domain/products/url';
import { categoryQueryOptions } from '@/lib/query/categories/categoriesQueryOptions';
import {
  productGroupsListQueryOptions,
  productVariantsListQueryOptions,
} from '@/lib/query/products/productsQueryOptions';
import { makeQueryClient } from '@/lib/query/queryClient';
import { getServerCategory } from '@/lib/server/api/categories';
import {
  getServerProductGroups,
  getServerProductVariants,
} from '@/lib/server/api/products';
import {
  getPaginationSearchInput,
  type SearchParamsInput,
} from '@/lib/utils/url';

type ProductsPageProps = {
  searchParams?: Promise<SearchParamsInput>;
};

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps = {}) {
  const resolvedSearchParams = await searchParams;
  const paginationInput = getPaginationSearchInput(resolvedSearchParams);
  const listMode = getProductsListMode(resolvedSearchParams?.listMode);
  const filter = getProductsListFilter(resolvedSearchParams);
  const queryClient = makeQueryClient();

  await Promise.all([
    listMode === PRODUCTS_LIST_MODE.variants
      ? queryClient.prefetchQuery(
          productVariantsListQueryOptions(
            getServerProductVariants,
            paginationInput,
            filter
          )
        )
      : queryClient.prefetchQuery(
          productGroupsListQueryOptions(
            getServerProductGroups,
            paginationInput,
            filter
          )
        ),
    // The applied filter chips show the category names on the first render.
    ...(filter?.categoryIds ?? []).map((categoryId) =>
      queryClient.prefetchQuery(
        categoryQueryOptions(categoryId, getServerCategory)
      )
    ),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProductsListView paginationInput={paginationInput} />
    </HydrationBoundary>
  );
}
