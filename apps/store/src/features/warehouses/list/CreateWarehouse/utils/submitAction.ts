import { createWarehouse } from '@/lib/client/api/warehouses';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type { CreateWarehouseFormValues } from './validations';

type CreateWarehouseFieldName = keyof CreateWarehouseFormValues;

const CREATE_WAREHOUSE_CODE_MAP = {
  [API_ERROR_CODES.WAREHOUSE_NAME_ALREADY_EXISTS]: 'name',
} as const;

export const submitCreateWarehouse = async (
  value: CreateWarehouseFormValues
) => {
  const address = value.address?.trim();

  const result = await createWarehouse({
    name: value.name.trim(),
    comment: value.comment.trim(),
    status: value.status,
    ...(address ? { address } : {}),
  });

  if (!result.ok) {
    return {
      ok: false,
      error: mapApiFormError<CreateWarehouseFieldName>(result.error, {
        codeMap: CREATE_WAREHOUSE_CODE_MAP,
      }),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
