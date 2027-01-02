import {
  type UpdateProductVariantFieldData,
  updateProductVariant,
} from '@/lib/client/api/products';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import type { UpdateProductVariantValues } from '../types';

type SubmitUpdateProductVariantArgs = {
  submitData: UpdateProductVariantFieldData;
  variantId: number;
};

const UPDATE_PRODUCT_VARIANT_FIELD_NAME_MAP = {
  unitOfMeasurementId: 'unitOfMeasurement',
} as const;

const UPDATE_PRODUCT_VARIANT_CODE_MAP = {
  [API_ERROR_CODES.MULTIPLE_ATTRIBUTE_VALUES_FOR_SAME_ATTRIBUTE]:
    'attributeValueIds',
  [API_ERROR_CODES.PRODUCT_VARIANT_BARCODE_ALREADY_EXISTS]: 'barcode',
  [API_ERROR_CODES.PRODUCT_VARIANT_SKU_ALREADY_EXISTS]: 'sku',
} as const;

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
      error: mapApiFormError<keyof UpdateProductVariantValues>(result.error, {
        codeMap: UPDATE_PRODUCT_VARIANT_CODE_MAP,
        fieldNameMap: UPDATE_PRODUCT_VARIANT_FIELD_NAME_MAP,
      }),
    };
  }

  return {
    ok: true as const,
    data: result.data,
  };
};
