import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { SuppliesListView } from '@/features/supplies';
import { getSuppliesListFilter } from '@/lib/domain/supplies/url';
import { makeQueryClient } from '@/lib/query/queryClient';
import { suppliesListQueryOptions } from '@/lib/query/supplies/suppliesQueryOptions';
import { getServerSupplies } from '@/lib/server/api/supplies';
import {
  getPaginationSearchInput,
  type SearchParamsInput,
} from '@/lib/utils/url';

type SuppliesPageProps = {
  searchParams?: Promise<SearchParamsInput>;
};

export default async function SuppliesPage({
  searchParams,
}: SuppliesPageProps = {}) {
  const resolvedSearchParams = await searchParams;
  const paginationInput = getPaginationSearchInput(resolvedSearchParams);
  const filter = getSuppliesListFilter(resolvedSearchParams);
  const queryClient = makeQueryClient();

  await queryClient.prefetchQuery(
    suppliesListQueryOptions(getServerSupplies, paginationInput, filter)
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SuppliesListView paginationInput={paginationInput} />
    </HydrationBoundary>
  );
}
