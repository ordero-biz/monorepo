import { PRODUCT_VARIANT_SEARCH_PARAM } from '@/lib/domain/products/constants';
import { TRANSFER_SOURCE_WAREHOUSE_SEARCH_PARAM } from '@/lib/domain/transfers/constants';

export const clientRoutes = {
  home: '/',
  signIn: '/sign-in',
  dashboard: '/dashboard',
  products: '/products',
  addProduct: '/products/add',
  categories: '/products/categories',
  attributes: '/products/attributes',
  supplies: '/warehouse/supplies',
  addSupply: '/warehouse/supplies/add',
  suppliers: '/warehouse/suppliers',
  surpluses: '/warehouse/surpluses',
  addSurplus: '/warehouse/surpluses/add',
  losses: '/warehouse/losses',
  addLoss: '/warehouse/losses/add',
  inventoryCounts: '/warehouse/inventory-counts',
  addInventoryCount: '/warehouse/inventory-counts/add',
  transfers: '/warehouse/transfers',
  addTransfer: '/warehouse/transfers/add',
  unitsOfMeasurement: '/warehouse/units-of-measurement',
  warehouses: '/warehouse',
} as const;

export const getAddTransferRoute = (sourceWarehouseId?: string | number) =>
  sourceWarehouseId === undefined
    ? clientRoutes.addTransfer
    : `${clientRoutes.addTransfer}?${TRANSFER_SOURCE_WAREHOUSE_SEARCH_PARAM}=${sourceWarehouseId}`;

export const getProductDetailRoute = (
  productGroupId: string | number,
  variantId?: string | number
) =>
  variantId === undefined
    ? `/products/${productGroupId}`
    : `/products/${productGroupId}?${PRODUCT_VARIANT_SEARCH_PARAM}=${variantId}`;

export const getAttributeDetailRoute = (attributeId: string | number) =>
  `/products/attributes/${attributeId}`;

export const getCategoryDetailRoute = (categoryId: string | number) =>
  `/products/categories/${categoryId}`;

export const getInventoryCountDetailRoute = (
  inventoryCountId: string | number
) => `/warehouse/inventory-counts/${inventoryCountId}`;

export const getLossDetailRoute = (lossId: string | number) =>
  `/warehouse/losses/${lossId}`;

export const getSupplierDetailRoute = (supplierId: string | number) =>
  `/warehouse/suppliers/${supplierId}`;

export const getSupplyDetailRoute = (supplyId: string | number) =>
  `/warehouse/supplies/${supplyId}`;

export const getSurplusDetailRoute = (surplusId: string | number) =>
  `/warehouse/surpluses/${surplusId}`;

export const getWarehouseDetailRoute = (warehouseId: string | number) =>
  `/warehouse/${warehouseId}`;

export const getTransferDetailRoute = (transferId: string | number) =>
  `/warehouse/transfers/${transferId}`;

export const getUnitOfMeasurementDetailRoute = (
  unitOfMeasurementId: string | number
) => `/warehouse/units-of-measurement/${unitOfMeasurementId}`;
