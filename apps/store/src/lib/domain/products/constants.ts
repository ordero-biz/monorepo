export const PRODUCTS_LIST_MODE = {
  productVariants: 'product-variants',
  productGroups: 'product-groups',
} as const;

export const PRODUCT_STATUS = {
  DRAFT: 'DRAFT',
  ACTIVE: 'ACTIVE',
} as const;

export const PRODUCTS_LIST_MODE_SEARCH_PARAM = 'listMode';
export const PRODUCT_VARIANT_SEARCH_PARAM = 'variant';

export const getProductsListMode = (value?: string | string[] | null) => {
  const listMode = Array.isArray(value) ? value[0] : value;

  return listMode === PRODUCTS_LIST_MODE.productGroups
    ? PRODUCTS_LIST_MODE.productGroups
    : PRODUCTS_LIST_MODE.productVariants;
};
