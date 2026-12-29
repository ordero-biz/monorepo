import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { LossesList, LossesListHeader } from '@/features/losses';
import { lossesListQueryOptions } from '@/lib/query/losses/lossesQueryOptions';
import { makeQueryClient } from '@/lib/query/queryClient';
import { getServerLosses } from '@/lib/server/api/losses';
import {
  getPaginationSearchInput,
  type SearchParamsInput,
} from '@/lib/utils/url';

type LossesPageProps = {
  searchParams?: Promise<SearchParamsInput>;
};

export default async function LossesPage({
  searchParams,
}: LossesPageProps = {}) {
  const paginationInput = getPaginationSearchInput(await searchParams);
  const queryClient = makeQueryClient();

  await queryClient.prefetchQuery(
    lossesListQueryOptions(getServerLosses, paginationInput)
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <div className="flex flex-col gap-[var(--space-2)]">
        <LossesListHeader />
        <LossesList paginationInput={paginationInput} />
      </div>
    </HydrationBoundary>
  );
}
