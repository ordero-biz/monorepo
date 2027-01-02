import {
  type CreateInventoryCountData,
  createInventoryCount,
} from '@/lib/client/api/inventory-counts';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';

const CREATE_INVENTORY_COUNT_CODE_MAP = {
  [API_ERROR_CODES.INVENTORY_COUNT_NUMBER_ALREADY_EXISTS]:
    'inventoryCountNumber',
  [API_ERROR_CODES.WAREHOUSE_NOT_ACTIVE]: 'warehouseId',
} as const;

export const submitCreateInventoryCount = async (
  submitData: CreateInventoryCountData
) => {
  const result = await createInventoryCount(submitData);

  if (!result.ok) {
    return {
      ok: false,
      error: mapApiFormError(result.error, {
        codeMap: CREATE_INVENTORY_COUNT_CODE_MAP,
      }),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
