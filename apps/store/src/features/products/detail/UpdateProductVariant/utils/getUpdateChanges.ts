import type { UpdateProductVariantFieldData } from '@/lib/client/api/products';
import type { ProductVariant } from '@/lib/domain/products/types';
import { getChangedValues } from '@/lib/utils/form/comparison/getChangedValues';
import { normalizeOptionalText } from '@/lib/utils/form/normalizeOptionalText';
import type { UpdateProductVariantValues } from '../types';
import { getProductVariantDefaultValues } from './fields';

type GetProductVariantUpdateChangesArgs = {
  formValue: UpdateProductVariantValues;
  variant: ProductVariant;
};

const normalizeAttributeValueIds = (ids: number[]) =>
  [...new Set(ids)].sort((firstId, secondId) => firstId - secondId);

const normalizeUpdateProductVariantFormData = (
  data: UpdateProductVariantValues
): UpdateProductVariantFieldData => ({
  attributeValueIds: normalizeAttributeValueIds(data.attributeValueIds),
  barcode: data.barcode.trim(),
  description: normalizeOptionalText(data.description) ?? null,
  name: data.name.trim(),
  sku: data.sku.trim(),
  unitOfMeasurementId: Number(data.unitOfMeasurement?.id),
});

export const getProductVariantUpdateChanges = ({
  formValue,
  variant,
}: GetProductVariantUpdateChangesArgs) =>
  getChangedValues({
    initialData: normalizeUpdateProductVariantFormData(
      getProductVariantDefaultValues(variant)
    ),
    submitData: normalizeUpdateProductVariantFormData(formValue),
  });
