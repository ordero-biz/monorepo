import type { ApiError } from '@ordero/api-types';
import { useToastManager } from '@ordero/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getUnitOfMeasurement,
  updateUnitOfMeasurement,
} from '@/lib/client/api/units-of-measurement';
import { UNIT_OF_MEASUREMENT_STATUS } from '@/lib/domain/units-of-measurement/constants';
import type { UnitOfMeasurement } from '@/lib/domain/units-of-measurement/types';
import { unitsOfMeasurementQueryKeys } from '@/lib/query/units-of-measurement/unitsOfMeasurementQueryKeys';
import { unitOfMeasurementQueryOptions } from '@/lib/query/units-of-measurement/unitsOfMeasurementQueryOptions';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { assertActivationConfirmed } from '@/lib/utils/assertActivationConfirmed';

export const useReviewProductUnitOfMeasurement = (
  unitOfMeasurementId: number
) => {
  const { add: addToast } = useToastManager();
  const queryClient = useQueryClient();

  const unitOfMeasurementQuery = useQuery({
    ...unitOfMeasurementQueryOptions(unitOfMeasurementId, getUnitOfMeasurement),
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const activateUnitOfMeasurement = useMutation<UnitOfMeasurement, ApiError>({
    mutationFn: async () => {
      const result = await updateUnitOfMeasurement({
        unitOfMeasurementId,
        status: UNIT_OF_MEASUREMENT_STATUS.ACTIVE,
      });

      return assertActivationConfirmed({
        activeStatus: UNIT_OF_MEASUREMENT_STATUS.ACTIVE,
        entityLabel: 'unit of measurement',
        result,
      });
    },
    onError: (error) => {
      addToast({
        description: getApiErrorMessage(error),
        type: 'error',
      });
    },
    onSuccess: (unitOfMeasurement) => {
      queryClient.setQueryData(
        unitsOfMeasurementQueryKeys.detail(unitOfMeasurement.id),
        unitOfMeasurement
      );

      // Mark related caches stale so lists and comboboxes reflect Active status.
      // Exclude this unit's exact detail query, already updated above.
      queryClient.invalidateQueries({
        queryKey: ['units-of-measurement'],
        predicate: (query) =>
          !(
            query.queryKey.length === 3 &&
            query.queryKey[1] === 'detail' &&
            query.queryKey[2] === String(unitOfMeasurementId)
          ),
      });
    },
  });

  return {
    unitOfMeasurementQuery,
    activateUnitOfMeasurement,
  };
};
