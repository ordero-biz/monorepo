import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { SurplusesList, SurplusesListHeader } from '@/features/surpluses';
import { makeQueryClient } from '@/lib/query/queryClient';
import { surplusesListQueryOptions } from '@/lib/query/surpluses/surplusesQueryOptions';
import { getServerSurpluses } from '@/lib/server/api/surpluses';
import {
  getPaginationSearchInput,
  type SearchParamsInput,
} from '@/lib/utils/url';

type SurplusesPageProps = {
  searchParams?: Promise<SearchParamsInput>;
};

export default async function SurplusesPage({
  searchParams,
}: SurplusesPageProps = {}) {
  const paginationInput = getPaginationSearchInput(await searchParams);
  const queryClient = makeQueryClient();

  await queryClient.prefetchQuery(
    surplusesListQueryOptions(getServerSurpluses, paginationInput)
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="flex flex-col gap-[var(--space-2)]">
        <SurplusesListHeader />
        <SurplusesList paginationInput={paginationInput} />
      </div>
    </HydrationBoundary>
  );
}
