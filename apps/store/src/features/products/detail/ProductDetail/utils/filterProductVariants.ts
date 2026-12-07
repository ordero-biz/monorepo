import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type {
  ProductStatus,
  ProductVariant,
} from '@/lib/domain/products/types';

export type VariantStatusFilter = 'ALL' | ProductStatus;

type FilterProductVariantsArgs = {
  searchQuery: string;
  statusFilter: VariantStatusFilter;
  variants: ProductVariant[];
};

export const normalizeVariantStatus = (status: string): ProductStatus =>
  status === PRODUCT_STATUS.ACTIVE
    ? PRODUCT_STATUS.ACTIVE
    : PRODUCT_STATUS.DRAFT;

const matchesSearchToken = (variant: ProductVariant, token: string) =>
  variant.name.toLowerCase().includes(token) ||
  variant.sku.toLowerCase().includes(token) ||
  variant.barcode.toLowerCase().includes(token) ||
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
    const normalizedStatus = normalizeVariantStatus(variant.status);

    if (statusFilter !== 'ALL' && normalizedStatus !== statusFilter) {
      return false;
    }

    if (tokens.length === 0) {
      return true;
    }

    return tokens.every((token) => matchesSearchToken(variant, token));
  });
};

export const getVariantStatusCounts = (variants: ProductVariant[]) => {
  let active = 0;
  let draft = 0;

  for (const variant of variants) {
    if (normalizeVariantStatus(variant.status) === PRODUCT_STATUS.ACTIVE) {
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
