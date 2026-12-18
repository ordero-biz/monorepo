import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { ProductsListView } from '@/features/products';
import { PRODUCTS_LIST_MODE } from '@/lib/domain/products/constants';
import {
  getProductsListFilter,
  getProductsListMode,
} from '@/lib/domain/products/url';
import {
  productGroupsListQueryOptions,
  productVariantsListQueryOptions,
} from '@/lib/query/products/productsQueryOptions';
import { makeQueryClient } from '@/lib/query/queryClient';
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

  if (listMode === PRODUCTS_LIST_MODE.productGroups) {
    await queryClient.prefetchQuery(
      productGroupsListQueryOptions(
        getServerProductGroups,
        paginationInput,
        filter
      )
    );
  } else {
    await queryClient.prefetchQuery(
      productVariantsListQueryOptions(
        getServerProductVariants,
        paginationInput,
        filter
      )
    );
  }

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProductsListView paginationInput={paginationInput} />
    </HydrationBoundary>
  );
}
