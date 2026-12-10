import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { LossDetail } from '@/features/losses';
import { lossQueryOptions } from '@/lib/query/losses/lossesQueryOptions';
import { makeQueryClient } from '@/lib/query/queryClient';
import { getServerLoss } from '@/lib/server/api/losses';

type LossDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function LossDetailPage({ params }: LossDetailPageProps) {
  const { id } = await params;
  const queryClient = makeQueryClient();

  await queryClient.prefetchQuery(lossQueryOptions(id, getServerLoss));

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <LossDetail lossId={id} />
    </HydrationBoundary>
  );
}
