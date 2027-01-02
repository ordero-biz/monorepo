import type { ApiError } from '@ordero/api-types';
import { createProductGroup } from '@/lib/client/api/products';
import {
  API_ERROR_CODES,
  API_ERROR_MESSAGES,
} from '@/lib/constants/apiErrorCodes';
import {
  type MappedFormApiError,
  mapApiFormError,
} from '@/lib/utils/form/error/mapApiFormError';
import type {
  CreateProductVariantValues,
  ProductVariantsCreationValues,
} from '../types';

const CREATE_PRODUCT_CODE_MAP = {
  [API_ERROR_CODES.PRODUCT_NAME_ALREADY_EXISTS]: 'name',
} as const;

const VARIANT_CONFLICT_CONFIG = {
  [API_ERROR_CODES.PRODUCT_VARIANT_SKU_ALREADY_EXISTS]: {
    field: 'sku',
    getValue: (details: Record<string, unknown>) => details.SKU ?? details.sku,
    message: API_ERROR_MESSAGES.PRODUCT_VARIANT_SKU_ALREADY_EXISTS,
  },
  [API_ERROR_CODES.PRODUCT_VARIANT_BARCODE_ALREADY_EXISTS]: {
    field: 'barcode',
    getValue: (details: Record<string, unknown>) => details.barcode,
    message: API_ERROR_MESSAGES.PRODUCT_VARIANT_BARCODE_ALREADY_EXISTS,
  },
} as const;

const mapProductVariantConflictError = (
  error: ApiError,
  variants: readonly CreateProductVariantValues[]
): MappedFormApiError | null => {
  const config =
    error.code && error.code in VARIANT_CONFLICT_CONFIG
      ? VARIANT_CONFLICT_CONFIG[
          error.code as keyof typeof VARIANT_CONFLICT_CONFIG
        ]
      : undefined;
  const rawValue =
    config && error.details ? config.getValue(error.details) : undefined;
  if (!config || typeof rawValue !== 'string' || !rawValue.trim()) return null;

  const conflictValue = rawValue.trim();
  const fieldErrors: Record<string, string> = {};
  variants.forEach((variant, index) => {
    if (variant[config.field].trim() === conflictValue) {
      fieldErrors[`productVariants[${index}].${config.field}`] = config.message;
    }
  });

  return Object.keys(fieldErrors).length > 0 ? { fieldErrors } : null;
};

const getOptionalDescription = (value: string) => {
  const description = value.trim();

  return description ? { description } : {};
};

const normalizeCreateProductFormData = (
  value: ProductVariantsCreationValues
) => ({
  categoryId: Number(value.category?.id),
  name: value.name.trim(),
  status: value.status,
  ...getOptionalDescription(value.description),
  productVariants: value.productVariants.map((productVariant) => ({
    attributeValueIds: productVariant.attributeValueIds,
    barcode: productVariant.barcode.trim(),
    name: productVariant.name.trim(),
    sku: productVariant.sku.trim(),
    status: productVariant.status,
    unitOfMeasurementId: Number(productVariant.unitOfMeasurement?.id),
    ...getOptionalDescription(productVariant.description),
  })),
});

export const submitCreateProduct = async (
  value: ProductVariantsCreationValues
) => {
  const normalizedFormData = normalizeCreateProductFormData(value);
  const result = await createProductGroup(normalizedFormData);

  if (!result.ok) {
    const mappedError =
      mapProductVariantConflictError(result.error, value.productVariants) ??
      mapApiFormError(result.error, { codeMap: CREATE_PRODUCT_CODE_MAP });

    return {
      ok: false,
      error: mappedError,
    } as const;
  }

  return {
    ok: true,
    data: result.data,
  } as const;
};
