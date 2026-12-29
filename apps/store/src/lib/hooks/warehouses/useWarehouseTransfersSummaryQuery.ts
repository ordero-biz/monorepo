'use client';

import { useQuery } from '@tanstack/react-query';
import { getWarehouseTransfersSummary } from '@/lib/client/api/warehouses';
import { WAREHOUSE_TRANSFER_SUMMARY_STATUSES } from '@/lib/domain/warehouses/constants';
import { warehouseTransfersSummaryQueryOptions } from '@/lib/query/warehouses/warehousesQueryOptions';

export const useWarehouseTransfersSummaryQuery = (
  warehouseId: string | number
) =>
  useQuery(
    warehouseTransfersSummaryQueryOptions({
      warehouseId,
      fetchWarehouseTransfersSummary: getWarehouseTransfersSummary,
      statuses: WAREHOUSE_TRANSFER_SUMMARY_STATUSES,
    })
  );
