import {
  type UpdateWarehouseFieldData,
  updateWarehouse,
} from '@/lib/client/api/warehouses';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type { WarehouseFormValues } from '../../../shared/validations';

type UpdateWarehouseFieldName = keyof WarehouseFormValues;

const UPDATE_WAREHOUSE_CODE_MAP = {
  [API_ERROR_CODES.WAREHOUSE_NAME_ALREADY_EXISTS]: 'name',
} as const;

type SubmitUpdateWarehouseArgs = {
  submitData: UpdateWarehouseFieldData;
  warehouseId: string | number;
};

export const submitUpdateWarehouse = async ({
  submitData,
  warehouseId,
}: SubmitUpdateWarehouseArgs) => {
  const result = await updateWarehouse({
    warehouseId,
    ...submitData,
  });

  if (!result.ok) {
    return {
      ok: false,
      error: mapApiFormError<UpdateWarehouseFieldName>(result.error, {
        codeMap: UPDATE_WAREHOUSE_CODE_MAP,
      }),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
