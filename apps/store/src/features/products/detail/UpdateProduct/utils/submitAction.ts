import {
  type UpdateProductGroupFieldData,
  updateProductGroup,
} from '@/lib/client/api/products';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type { UpdateProductValues } from '../types';

type SubmitUpdateProductArgs = {
  productId: string | number;
  submitData: UpdateProductGroupFieldData;
};

const UPDATE_PRODUCT_FIELD_NAME_MAP = {
  categoryId: 'category',
} as const;

const UPDATE_PRODUCT_CODE_MAP = {
  [API_ERROR_CODES.PRODUCT_NAME_ALREADY_EXISTS]: 'name',
} as const;

export const submitUpdateProduct = async ({
  productId,
  submitData,
}: SubmitUpdateProductArgs) => {
  const result = await updateProductGroup({
    productGroupId: productId,
    ...submitData,
  });

  if (!result.ok) {
    return {
      ok: false,
      error: mapApiFormError<keyof UpdateProductValues>(result.error, {
        codeMap: UPDATE_PRODUCT_CODE_MAP,
        fieldNameMap: UPDATE_PRODUCT_FIELD_NAME_MAP,
      }),
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
