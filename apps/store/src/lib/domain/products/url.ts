import { PRODUCTS_LIST_MODE } from './constants';

export const getProductsListMode = (value?: string | string[] | null) => {
  const listMode = Array.isArray(value) ? value[0] : value;

  return listMode === PRODUCTS_LIST_MODE.productGroups
    ? PRODUCTS_LIST_MODE.productGroups
    : PRODUCTS_LIST_MODE.productVariants;
};
