import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { ProductDetail } from '@/features/products';
import { PRODUCT_VARIANT_SEARCH_PARAM } from '@/lib/domain/products/constants';
import { productGroupQueryOptions } from '@/lib/query/products/productsQueryOptions';
import { makeQueryClient } from '@/lib/query/queryClient';
import { getServerProductGroup } from '@/lib/server/api/products';

type ProductDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ProductDetailPage({
  params,
  searchParams,
}: ProductDetailPageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const rawVariantParam = resolvedSearchParams?.[PRODUCT_VARIANT_SEARCH_PARAM];
  const initialVariantId = Array.isArray(rawVariantParam)
    ? rawVariantParam[0]
    : rawVariantParam;

  const queryClient = makeQueryClient();

  await queryClient.prefetchQuery(
    productGroupQueryOptions(id, getServerProductGroup)
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ProductDetail initialVariantId={initialVariantId} productId={id} />
    </HydrationBoundary>
  );
}
