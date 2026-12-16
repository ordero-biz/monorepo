import { usePathname, useSearchParams } from 'next/navigation';
import { useLayoutEffect, useRef } from 'react';
import { PRODUCT_VARIANT_SEARCH_PARAM } from '@/lib/domain/products/constants';
import type { ProductVariant } from '@/lib/domain/products/types';
import {
  buildProductVariantHistoryState,
  getProductVariantHistoryDepth,
} from '../utils/productVariantHistory';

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
  const mountedPathnameRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    mountedPathnameRef.current = pathname;

    return () => {
      mountedPathnameRef.current = null;
    };
  }, [pathname]);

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
    // A pending mutation can finish after the product page has been left.
    if (
      mountedPathnameRef.current !== pathname ||
      window.location.pathname !== pathname
    ) {
      return;
    }

    const nextRawVariantId =
      nextVariantId === null ? null : String(nextVariantId);
    const nextParams = new URLSearchParams(window.location.search);

    if (nextParams.get(PRODUCT_VARIANT_SEARCH_PARAM) === nextRawVariantId) {
      return;
    }

    if (nextRawVariantId === null) {
      nextParams.delete(PRODUCT_VARIANT_SEARCH_PARAM);
    } else {
      nextParams.set(PRODUCT_VARIANT_SEARCH_PARAM, nextRawVariantId);
    }

    const queryString = nextParams.toString();
    const nextUrl = queryString ? `${pathname}?${queryString}` : pathname;

    const currentDepth = getProductVariantHistoryDepth(pathname);

    if (replace) {
      window.history.replaceState(
        buildProductVariantHistoryState({ depth: currentDepth, pathname }),
        '',
        nextUrl
      );
      return;
    }

    window.history.pushState(
      buildProductVariantHistoryState({ depth: currentDepth + 1, pathname }),
      '',
      nextUrl
    );
  };

  return {
    activeVariant,
    clearVariantSelection: () => updateVariantParam(null, { replace: true }),
    hasExplicitSelection,
    selectVariant: (variantId: number, options?: UpdateVariantParamOptions) =>
      updateVariantParam(variantId, options),
  };
};
