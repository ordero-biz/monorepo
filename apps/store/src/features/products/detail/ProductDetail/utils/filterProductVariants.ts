import {
  PRODUCT_STATUS,
  VARIANT_STATUS_FILTER,
} from '@/lib/domain/products/constants';
import type { ProductVariant } from '@/lib/domain/products/types';
import type { VariantStatusCounts, VariantStatusFilter } from '../types';

type FilterProductVariantsArgs = {
  searchQuery: string;
  statusFilter: VariantStatusFilter;
  variants: ProductVariant[];
};

const matchesSearchToken = (variant: ProductVariant, token: string) =>
  variant.name.toLowerCase().includes(token) ||
  variant.sku.toLowerCase().includes(token) ||
  variant.barcode.toLowerCase().includes(token) ||
  variant.unitOfMeasurement.name.toLowerCase().includes(token) ||
  Boolean(variant.unitOfMeasurement.symbol?.toLowerCase().includes(token)) ||
  variant.productVariantAttributeValues.some(({ attributeValue }) =>
    attributeValue.name.toLowerCase().includes(token)
  );

export const filterProductVariants = ({
  searchQuery,
  statusFilter,
  variants,
}: FilterProductVariantsArgs) => {
  const tokens = searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);

  return variants.filter((variant) => {
    if (
      statusFilter !== VARIANT_STATUS_FILTER.ALL &&
      variant.status !== statusFilter
    ) {
      return false;
    }

    if (tokens.length === 0) {
      return true;
    }

    return tokens.every((token) => matchesSearchToken(variant, token));
  });
};

export const getVariantStatusCounts = (
  variants: ProductVariant[]
): VariantStatusCounts => {
  let active = 0;
  let draft = 0;

  for (const variant of variants) {
    if (variant.status === PRODUCT_STATUS.ACTIVE) {
      active += 1;
    } else {
      draft += 1;
    }
  }

  return {
    active,
    all: variants.length,
    draft,
  };
};
