import { createProductGroup } from '@/lib/client/api/products';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import type { ProductVariantsCreationValues } from '../types';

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
