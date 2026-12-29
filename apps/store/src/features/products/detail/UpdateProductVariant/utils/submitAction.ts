import {
  type UpdateProductVariantFieldData,
  updateProductVariant,
} from '@/lib/client/api/products';
import { getApiErrorMessage } from '@/lib/utils/apiError';

type SubmitUpdateProductVariantArgs = {
  submitData: UpdateProductVariantFieldData;
  variantId: number;
};

export const submitUpdateProductVariant = async ({
  submitData,
  variantId,
}: SubmitUpdateProductVariantArgs) => {
  const result = await updateProductVariant({
    productVariantId: variantId,
    ...submitData,
  });

  if (!result.ok) {
    return {
      ok: false as const,
      error: {
        fieldErrors: result.error.fieldErrors,
        formError: getApiErrorMessage(result.error),
      },
    };
  }

  return {
    ok: true as const,
    data: result.data,
  };
};
