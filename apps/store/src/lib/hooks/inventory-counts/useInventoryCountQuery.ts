'use client';

import { useQuery } from '@tanstack/react-query';
import { getInventoryCount } from '@/lib/client/api/inventory-counts';
import { inventoryCountQueryOptions } from '@/lib/query/inventory-counts/inventoryCountsQueryOptions';

export const useInventoryCountQuery = (inventoryCountId: string | number) =>
  useQuery(inventoryCountQueryOptions(inventoryCountId, getInventoryCount));
