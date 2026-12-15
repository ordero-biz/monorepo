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
    const fieldErrors = result.error.fieldErrors;
    const hasFieldErrors =
      fieldErrors !== undefined && Object.keys(fieldErrors).length > 0;

    return {
      ok: false as const,
      error: {
        fieldErrors,
        formError: hasFieldErrors
          ? undefined
          : getApiErrorMessage(result.error),
      },
    };
  }

  return {
    ok: true as const,
    data: result.data,
  };
};
