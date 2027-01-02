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

const mapProductVariantConflictError = (
  error: ApiError,
  variants: readonly CreateProductVariantValues[]
): MappedFormApiError | null => {
  if (error.code === API_ERROR_CODES.PRODUCT_VARIANT_SKU_ALREADY_EXISTS) {
    const rawSku = error.details?.SKU ?? error.details?.sku;
    if (typeof rawSku !== 'string' || !rawSku.trim()) return null;
    const conflictSku = rawSku.trim();
    const fieldErrors: Record<string, string> = {};
    variants.forEach((variant, index) => {
      if (variant.sku.trim() === conflictSku) {
        fieldErrors[`productVariants[${index}].sku`] =
          API_ERROR_MESSAGES.PRODUCT_VARIANT_SKU_ALREADY_EXISTS;
      }
    });
    return Object.keys(fieldErrors).length > 0 ? { fieldErrors } : null;
  }

  if (error.code === API_ERROR_CODES.PRODUCT_VARIANT_BARCODE_ALREADY_EXISTS) {
    const rawBarcode = error.details?.barcode;
    if (typeof rawBarcode !== 'string' || !rawBarcode.trim()) return null;
    const conflictBarcode = rawBarcode.trim();
    const fieldErrors: Record<string, string> = {};
    variants.forEach((variant, index) => {
      if (variant.barcode.trim() === conflictBarcode) {
        fieldErrors[`productVariants[${index}].barcode`] =
          API_ERROR_MESSAGES.PRODUCT_VARIANT_BARCODE_ALREADY_EXISTS;
      }
    });
    return Object.keys(fieldErrors).length > 0 ? { fieldErrors } : null;
  }

  return null;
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
