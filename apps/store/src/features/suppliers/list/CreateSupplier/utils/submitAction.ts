import { createSupplier } from '@/lib/client/api/suppliers';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type { CreateSupplierFormValues } from './validations';

type CreateSupplierFieldName = keyof CreateSupplierFormValues;

const CREATE_SUPPLIER_CODE_MAP = {
  [API_ERROR_CODES.SUPPLIER_NAME_ALREADY_EXISTS]: 'name',
} as const;

const normalizeCreateSupplierFormData = (data: CreateSupplierFormValues) => {
  const email = data.email?.trim();
  const phone = data.phone?.trim();
  const address = data.address?.trim();
  const comment = data.comment?.trim();

  return {
    name: data.name.trim(),
    status: data.status,
    ...(email ? { email } : {}),
    ...(phone ? { phone } : {}),
    ...(address ? { address } : {}),
    ...(comment ? { comment } : {}),
  };
};

export const submitCreateSupplier = async (value: CreateSupplierFormValues) => {
  const normalizedFormData = normalizeCreateSupplierFormData(value);
  const result = await createSupplier(normalizedFormData);

  if (!result.ok) {
    return {
      ok: false,
      error: mapApiFormError<CreateSupplierFieldName>(result.error, {
        codeMap: CREATE_SUPPLIER_CODE_MAP,
      }),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
