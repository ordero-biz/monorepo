import { createUnitOfMeasurement } from '@/lib/client/api/units-of-measurement';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type { CreateUnitOfMeasurementFormValues } from './validations';

const CREATE_UNIT_OF_MEASUREMENT_CODE_MAP = {
  [API_ERROR_CODES.UNIT_OF_MEASUREMENT_NAME_ALREADY_EXISTS]: 'name',
} as const;

const normalizeCreateUnitOfMeasurementFormData = (
  data: CreateUnitOfMeasurementFormValues
) => {
  const symbol = data.symbol?.trim();
  const comment = data.comment?.trim();

  return {
    name: data.name.trim(),
    status: data.status,
    ...(symbol ? { symbol } : {}),
    ...(comment ? { comment } : {}),
  };
};

export const submitCreateUnitOfMeasurement = async (
  value: CreateUnitOfMeasurementFormValues
) => {
  const normalizedFormData = normalizeCreateUnitOfMeasurementFormData(value);
  const result = await createUnitOfMeasurement(normalizedFormData);

  if (!result.ok) {
    return {
      ok: false,
      error: mapApiFormError<keyof CreateUnitOfMeasurementFormValues>(
        result.error,
        {
          codeMap: CREATE_UNIT_OF_MEASUREMENT_CODE_MAP,
        }
      ),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
