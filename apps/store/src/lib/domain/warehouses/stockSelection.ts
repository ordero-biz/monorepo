import type { WarehouseProductSelection } from './types';

export const getStockItemKey = (item: WarehouseProductSelection) =>
  `${item.productVariant.id}:${item.unitOfMeasurement.id}`;

export const getPickedStockItemKeys = (
  rows: readonly { stockItem: WarehouseProductSelection | null }[]
) => {
  const keys = new Set<string>();
  for (const { stockItem } of rows) {
    if (stockItem) keys.add(getStockItemKey(stockItem));
  }
  return keys;
};

export const hasStockItemChanged = (
  previous: WarehouseProductSelection | null,
  next: WarehouseProductSelection | null
) =>
  (previous && getStockItemKey(previous)) !== (next && getStockItemKey(next));
