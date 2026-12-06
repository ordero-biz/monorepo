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

export const filterProductVariants = ({
  searchQuery,
  statusFilter,
  variants,
}: FilterProductVariantsArgs) => {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return variants.filter((variant) => {
    const normalizedStatus = normalizeVariantStatus(variant.status);

    if (statusFilter !== 'ALL' && normalizedStatus !== statusFilter) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    if (
      variant.name.toLowerCase().includes(normalizedQuery) ||
      variant.sku.toLowerCase().includes(normalizedQuery) ||
      variant.barcode.toLowerCase().includes(normalizedQuery)
    ) {
      return true;
    }

    return variant.productVariantAttributeValues.some(
      ({ attribute, attributeValue }) =>
        attribute.name.toLowerCase().includes(normalizedQuery) ||
        attributeValue.name.toLowerCase().includes(normalizedQuery)
    );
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
