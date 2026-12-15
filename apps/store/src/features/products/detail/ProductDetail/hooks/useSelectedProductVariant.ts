import { usePathname, useSearchParams } from 'next/navigation';
import { PRODUCT_VARIANT_SEARCH_PARAM } from '@/lib/domain/products/constants';
import type { ProductVariant } from '@/lib/domain/products/types';

type UseSelectedProductVariantArgs = {
  filteredVariants: ProductVariant[];
};

type UpdateVariantParamOptions = {
  replace?: boolean;
};

export const useSelectedProductVariant = ({
  filteredVariants,
}: UseSelectedProductVariantArgs) => {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const rawVariantId = searchParams.get(PRODUCT_VARIANT_SEARCH_PARAM);
  const filteredSelectedVariant = rawVariantId
    ? filteredVariants.find((variant) => String(variant.id) === rawVariantId)
    : undefined;

  const hasExplicitSelection = Boolean(filteredSelectedVariant);
  const activeVariant = filteredSelectedVariant ?? filteredVariants[0];

  const updateVariantParam = (
    nextVariantId: number | null,
    { replace = false }: UpdateVariantParamOptions = {}
  ) => {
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

    if (replace) {
      window.history.replaceState(null, '', nextUrl);
      return;
    }

    window.history.pushState(null, '', nextUrl);
  };

  return {
    activeVariant,
    clearVariantSelection: () => updateVariantParam(null, { replace: true }),
    hasExplicitSelection,
    selectVariant: (variantId: number, options?: UpdateVariantParamOptions) =>
      updateVariantParam(variantId, options),
  };
};
