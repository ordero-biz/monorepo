import {
  type UpdateUnitOfMeasurementFieldData,
  updateUnitOfMeasurement,
} from '@/lib/client/api/units-of-measurement';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type { UpdateUnitOfMeasurementFormValues } from './validations';

const UPDATE_UNIT_OF_MEASUREMENT_CODE_MAP = {
  [API_ERROR_CODES.UNIT_OF_MEASUREMENT_NAME_ALREADY_EXISTS]: 'name',
} as const;

type SubmitUpdateUnitOfMeasurementArgs = {
  submitData: UpdateUnitOfMeasurementFieldData;
  unitOfMeasurementId: string | number;
};

export const submitUpdateUnitOfMeasurement = async ({
  submitData,
  unitOfMeasurementId,
}: SubmitUpdateUnitOfMeasurementArgs) => {
  const result = await updateUnitOfMeasurement({
    unitOfMeasurementId,
    ...submitData,
  });

  if (!result.ok) {
    return {
      ok: false,
      error: mapApiFormError<keyof UpdateUnitOfMeasurementFormValues>(
        result.error,
        {
          codeMap: UPDATE_UNIT_OF_MEASUREMENT_CODE_MAP,
        }
      ),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
