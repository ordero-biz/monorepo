import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { ProductDetail } from '@/features/products';
import { productGroupQueryOptions } from '@/lib/query/products/productsQueryOptions';
import { makeQueryClient } from '@/lib/query/queryClient';
import { getServerProductGroup } from '@/lib/server/api/products';

type ProductDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { id } = await params;
  const queryClient = makeQueryClient();

  await queryClient.prefetchQuery(
    productGroupQueryOptions(id, getServerProductGroup)
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProductDetail productId={id} />
    </HydrationBoundary>
  );
}
