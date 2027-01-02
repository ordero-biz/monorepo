export const PRODUCTS_LIST_MODE = {
  products: 'products',
  variants: 'variants',
} as const;

export const PRODUCT_STATUS = {
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
} as const;

export const VARIANT_STATUS_FILTER = {
  ALL: 'ALL',
  ...PRODUCT_STATUS,
} as const;

export const PRODUCTS_LIST_MODE_SEARCH_PARAM = 'listMode';
export const PRODUCT_VARIANT_SEARCH_PARAM = 'variant';
export const PRODUCTS_CATEGORY_SEARCH_PARAM = 'categoryIds';
