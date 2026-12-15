import {
  type CreateProductVariantItemInput,
  createProductVariants,
} from '@/lib/client/api/products';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { getApiErrorMessage } from '@/lib/utils/apiError';
import { normalizeOptionalText } from '@/lib/utils/form/normalizeOptionalText';
import type { CreateProductVariantValues } from '../types';

type SubmitCreateProductVariantArgs = {
  productId: number;
  values: CreateProductVariantValues;
};

const normalizeFieldErrorKey = (key: string) =>
  key.replace(/^(?:variants|productVariants)?\[\d+\]\./, '');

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
    const rawFieldErrors = result.error.fieldErrors;
    const fieldErrors = rawFieldErrors
      ? Object.fromEntries(
          Object.entries(rawFieldErrors).map(([field, error]) => [
            normalizeFieldErrorKey(field),
            error,
          ])
        )
      : undefined;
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
    data: result.data[0],
  };
};
