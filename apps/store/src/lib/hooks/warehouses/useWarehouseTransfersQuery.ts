'use client';

import { useQuery } from '@tanstack/react-query';
import { getWarehouseTransfers } from '@/lib/client/api/warehouses';
import type { WarehouseTransferFilter } from '@/lib/domain/warehouses/types';
import { warehouseTransfersQueryOptions } from '@/lib/query/warehouses/warehousesQueryOptions';
import type { PaginationSearchInput } from '@/lib/utils/url';

export const useWarehouseTransfersQuery = (
  warehouseId: string | number,
  input?: PaginationSearchInput,
  filter?: WarehouseTransferFilter
) =>
  useQuery(
    warehouseTransfersQueryOptions({
      warehouseId,
      fetchWarehouseTransfers: getWarehouseTransfers,
      input,
      filter,
    })
  );
