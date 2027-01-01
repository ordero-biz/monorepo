'use client';

import { useQuery } from '@tanstack/react-query';
import { getWarehouse } from '@/lib/client/api/warehouses';
import { warehouseQueryOptions } from '@/lib/query/warehouses/warehousesQueryOptions';

type WarehouseQueryOptions = {
  enabled?: boolean;
};

export const useWarehouseQuery = (
  warehouseId: string | number,
  options?: WarehouseQueryOptions
) =>
  useQuery({
    ...warehouseQueryOptions(warehouseId, getWarehouse),
    enabled: options?.enabled,
  });
