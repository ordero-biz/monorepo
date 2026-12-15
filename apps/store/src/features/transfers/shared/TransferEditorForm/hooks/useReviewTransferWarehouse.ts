import type { ApiError } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getWarehouse, updateWarehouse } from '@/lib/client/api/warehouses';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import type { Warehouse } from '@/lib/domain/warehouses/types';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import { warehouseQueryOptions } from '@/lib/query/warehouses/warehousesQueryOptions';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { assertActivationConfirmed } from '@/lib/utils/assertActivationConfirmed';

export const useReviewTransferWarehouse = (warehouseId: number) => {
  const { add: addToast } = useToastManager();
  const queryClient = useQueryClient();

  const warehouseQuery = useQuery({
    ...warehouseQueryOptions(warehouseId, getWarehouse),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
  });

  const activateWarehouse = useMutation<Warehouse, ApiError>({
    mutationFn: async () => {
      const result = await updateWarehouse({
        warehouseId,
        status: WAREHOUSE_STATUS.ACTIVE,
      });

      return assertActivationConfirmed({
        activeStatus: WAREHOUSE_STATUS.ACTIVE,
        entityLabel: 'warehouse',
        result,
      });
    },
    onError: (error) => {
      addToast({
        description: getApiErrorMessage(error),
        type: 'error',
      });
    },
    onSuccess: (warehouse) => {
      queryClient.setQueryData(
        warehousesQueryKeys.detail(warehouse.id),
        warehouse
      );
      queryClient.invalidateQueries({ queryKey: warehousesQueryKeys.list });
    },
  });

  return {
    warehouseQuery,
    activateWarehouse,
  };
};
