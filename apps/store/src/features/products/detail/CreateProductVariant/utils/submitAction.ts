import {
  type CreateProductVariantItemInput,
  createProductVariants,
} from '@/lib/client/api/products';
import { API_ERROR_CODES } from '@/lib/constants/apiErrorCodes';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { mapApiFormError } from '@/lib/utils/form/error/mapApiFormError';
import { normalizeOptionalText } from '@/lib/utils/form/normalizeOptionalText';
import type { CreateProductVariantValues } from '../types';

type SubmitCreateProductVariantArgs = {
  productId: number;
  values: CreateProductVariantValues;
};

const CREATE_PRODUCT_VARIANT_CODE_MAP = {
  [API_ERROR_CODES.MULTIPLE_ATTRIBUTE_VALUES_FOR_SAME_ATTRIBUTE]:
    'attributeValueIds',
  [API_ERROR_CODES.PRODUCT_VARIANT_BARCODE_ALREADY_EXISTS]: 'barcode',
  [API_ERROR_CODES.PRODUCT_VARIANT_SKU_ALREADY_EXISTS]: 'sku',
} as const;

const mapCreateProductVariantWireField = (
  wireField: string
): keyof CreateProductVariantValues => {
  const stripped = wireField.replace(
    /^(?:request|variants|productVariants)?\[\d+\]\./,
    ''
  );

  return (
    stripped === 'unitOfMeasurementId' ? 'unitOfMeasurement' : stripped
  ) as keyof CreateProductVariantValues;
};

const normalizeCreateProductVariantPayload = (
  values: CreateProductVariantValues
): CreateProductVariantItemInput => {
  const description = normalizeOptionalText(values.description);
  const attributeValueIds = [...new Set(values.attributeValueIds)].sort(
    (firstId, secondId) => firstId - secondId
  );

  return {
    ...(attributeValueIds.length > 0 ? { attributeValueIds } : {}),
    barcode: values.barcode.trim(),
    ...(description ? { description } : {}),
    name: values.name.trim(),
    sku: values.sku.trim(),
    status: PRODUCT_STATUS.DRAFT,
    unitOfMeasurementId: Number(values.unitOfMeasurement?.id),
  };
};

export const submitCreateProductVariant = async ({
  productId,
  values,
}: SubmitCreateProductVariantArgs) => {
  const result = await createProductVariants({
    productGroupId: productId,
    variants: [normalizeCreateProductVariantPayload(values)],
  });

  if (!result.ok) {
    return {
      ok: false as const,
      error: mapApiFormError<keyof CreateProductVariantValues>(result.error, {
        codeMap: CREATE_PRODUCT_VARIANT_CODE_MAP,
        fieldNameMap: mapCreateProductVariantWireField,
      }),
    };
  }

  return {
    ok: true as const,
    data: result.data[0],
  };
};
