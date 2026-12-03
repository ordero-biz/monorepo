import {
  type UpdateProductGroupFieldData,
  updateProductGroup,
} from '@/lib/client/api/products';
import { getApiErrorMessage } from '@/lib/utils/apiError';

type SubmitUpdateProductArgs = {
  productId: string | number;
  submitData: UpdateProductGroupFieldData;
};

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
      error: {
        fieldErrors: result.error.fieldErrors,
        formError: getApiErrorMessage(result.error),
      },
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
