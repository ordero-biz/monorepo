import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { SurplusDetail } from '@/features/surpluses';
import { makeQueryClient } from '@/lib/query/queryClient';
import { surplusQueryOptions } from '@/lib/query/surpluses/surplusesQueryOptions';
import { getServerSurplus } from '@/lib/server/api/surpluses';

type SurplusDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function SurplusDetailPage({
  params,
}: SurplusDetailPageProps) {
  const { id } = await params;
  const queryClient = makeQueryClient();

  await queryClient.prefetchQuery(surplusQueryOptions(id, getServerSurplus));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SurplusDetail surplusId={id} />
    </HydrationBoundary>
  );
}
