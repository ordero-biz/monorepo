export const CLIENT_AUTH_PATHS = {
  signIn: '/api/auth/sign-in',
  logout: '/api/auth/logout',
  session: '/api/auth/session',
} as const;

export const CLIENT_BACKEND_PATHS = {
  attributes: '/api/backend/api/v1/attributes',
  attributesDropdown: '/api/backend/api/v1/attributes/dropdown',
  attribute: '/api/backend/api/v1/attributes/{id}',
  attributeValues: '/api/backend/api/v1/attributes/{id}/values',
  attributeValuesBulk: '/api/backend/api/v1/attributes/{id}/values/bulk',
  attributeValuesDelete: '/api/backend/api/v1/attributes/values',
  attributeValue: '/api/backend/api/v1/attributes/values/{id}',
  categories: '/api/backend/api/v1/categories',
  category: '/api/backend/api/v1/categories/{id}',
  categoryChildren: '/api/backend/api/v1/categories/{parentId}/children',
  inventoryCounts: '/api/backend/api/v1/inventory-counts',
  inventoryCount: '/api/backend/api/v1/inventory-counts/{id}',
  inventoryCountComplete: '/api/backend/api/v1/inventory-counts/complete',
  losses: '/api/backend/api/v1/inventory-losses',
  loss: '/api/backend/api/v1/inventory-losses/{id}',
  productGroups: '/api/backend/api/v1/products',
  productGroup: '/api/backend/api/v1/products/{id}',
  productGroupVariants: '/api/backend/api/v1/products/{id}/variants',
  productVariants: '/api/backend/api/v1/products/variants',
  productVariant: '/api/backend/api/v1/products/variants/{id}',
  supplies: '/api/backend/api/v1/supplies',
  supply: '/api/backend/api/v1/supplies/{id}',
  surpluses: '/api/backend/api/v1/inventory-surpluses',
  surplus: '/api/backend/api/v1/inventory-surpluses/{id}',
  suppliers: '/api/backend/api/v1/suppliers',
  supplier: '/api/backend/api/v1/suppliers/{id}',
  unitsOfMeasurement: '/api/backend/api/v1/units-of-measurement',
  unitOfMeasurement: '/api/backend/api/v1/units-of-measurement/{id}',
  transfers: '/api/backend/api/v1/warehouse-transfers',
  transfer: '/api/backend/api/v1/warehouse-transfers/{id}',
  transferAccept: '/api/backend/api/v1/warehouse-transfers/{id}/accept',
  transferLossPreview:
    '/api/backend/api/v1/warehouse-transfers/{id}/acceptance-preview/losses',
  transferSurplusPreview:
    '/api/backend/api/v1/warehouse-transfers/{id}/acceptance-preview/surpluses',
  transferReject: '/api/backend/api/v1/warehouse-transfers/{id}/reject',
  transferReceiveReturn:
    '/api/backend/api/v1/warehouse-transfers/{id}/receive-return',
  warehouses: '/api/backend/api/v1/warehouses',
  warehouse: '/api/backend/api/v1/warehouses/{id}',
  warehouseStock: '/api/backend/api/v1/warehouses/{id}/stock',
  warehouseSupplies: '/api/backend/api/v1/warehouses/{id}/supplies',
  warehouseTransfers: '/api/backend/api/v1/warehouses/{id}/transfers',
  warehouseIncomingTransfers:
    '/api/backend/api/v1/warehouses/{id}/transfers/incoming',
  warehouseOutgoingTransfers:
    '/api/backend/api/v1/warehouses/{id}/transfers/outgoing',
  warehouseTransfersSummary:
    '/api/backend/api/v1/warehouses/{id}/transfers/summary',
} as const;
