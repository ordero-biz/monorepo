import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { InventoryCountsListView } from '@/features/inventory-counts';
import { getInventoryCountsListFilter } from '@/lib/domain/inventory-counts/url';
import { inventoryCountsListQueryOptions } from '@/lib/query/inventory-counts/inventoryCountsQueryOptions';
import { makeQueryClient } from '@/lib/query/queryClient';
import { warehouseQueryOptions } from '@/lib/query/warehouses/warehousesQueryOptions';
import { getServerInventoryCounts } from '@/lib/server/api/inventory-counts';
import { getServerWarehouse } from '@/lib/server/api/warehouses';
import {
  getPaginationSearchInput,
  type SearchParamsInput,
} from '@/lib/utils/url';

type InventoryCountsPageProps = {
  searchParams?: Promise<SearchParamsInput>;
};

export default async function InventoryCountsPage({
  searchParams,
}: InventoryCountsPageProps = {}) {
  const resolvedSearchParams = await searchParams;
  const paginationInput = getPaginationSearchInput(resolvedSearchParams);
  const filter = getInventoryCountsListFilter(resolvedSearchParams);
  const queryClient = makeQueryClient();

  await Promise.all([
    queryClient.prefetchQuery(
      inventoryCountsListQueryOptions(
        getServerInventoryCounts,
        paginationInput,
        filter
      )
    ),
    // The applied filter chip shows the warehouse name on the first render.
    filter?.warehouseId
      ? queryClient.prefetchQuery(
          warehouseQueryOptions(filter.warehouseId, getServerWarehouse)
        )
      : undefined,
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <InventoryCountsListView paginationInput={paginationInput} />
    </HydrationBoundary>
  );
}
