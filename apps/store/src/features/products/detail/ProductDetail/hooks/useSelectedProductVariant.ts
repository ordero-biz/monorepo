import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { PRODUCT_VARIANT_SEARCH_PARAM } from '@/lib/domain/products/constants';
import type { ProductVariant } from '@/lib/domain/products/types';

type UseSelectedProductVariantArgs = {
  filteredVariants: ProductVariant[];
};

export const useSelectedProductVariant = ({
  filteredVariants,
}: UseSelectedProductVariantArgs) => {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const rawVariantId = searchParams.get(PRODUCT_VARIANT_SEARCH_PARAM);
  const filteredSelectedVariant = rawVariantId
    ? filteredVariants.find((variant) => String(variant.id) === rawVariantId)
    : undefined;

  const hasExplicitSelection = Boolean(filteredSelectedVariant);
  const activeVariant = filteredSelectedVariant ?? filteredVariants[0];

  const updateVariantParam = (nextVariantId: number | null) => {
    const nextRawVariantId =
      nextVariantId === null ? null : String(nextVariantId);

    if (rawVariantId === nextRawVariantId) {
      return;
    }

    const nextParams = new URLSearchParams(searchParams.toString());

    if (nextRawVariantId === null) {
      nextParams.delete(PRODUCT_VARIANT_SEARCH_PARAM);
    } else {
      nextParams.set(PRODUCT_VARIANT_SEARCH_PARAM, nextRawVariantId);
    }

    const queryString = nextParams.toString();
    const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;

    router.push(nextUrl, { scroll: false });
  };

  return {
    activeVariant,
    clearVariantSelection: () => updateVariantParam(null),
    hasExplicitSelection,
    selectVariant: (variantId: number) => updateVariantParam(variantId),
  };
};
