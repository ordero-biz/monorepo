import {
  type UpdateSupplierFieldData,
  updateSupplier,
} from '@/lib/client/api/suppliers';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type { UpdateSupplierFormValues } from './validations';

type UpdateSupplierFieldName = keyof UpdateSupplierFormValues;

const UPDATE_SUPPLIER_CODE_MAP = {
  [API_ERROR_CODES.SUPPLIER_NAME_ALREADY_EXISTS]: 'name',
} as const;

type SubmitUpdateSupplierArgs = {
  supplierId: string | number;
  submitData: UpdateSupplierFieldData;
};

export const submitUpdateSupplier = async ({
  supplierId,
  submitData,
}: SubmitUpdateSupplierArgs) => {
  const result = await updateSupplier({ supplierId, ...submitData });

  if (!result.ok) {
    return {
      ok: false,
      error: mapApiFormError<UpdateSupplierFieldName>(result.error, {
        codeMap: UPDATE_SUPPLIER_CODE_MAP,
      }),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
