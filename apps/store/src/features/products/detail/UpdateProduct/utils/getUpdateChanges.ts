import type { UpdateProductGroupFieldData } from '@/lib/client/api/products';
import type { ProductGroupDetails } from '@/lib/domain/products/types';
import { getChangedValues } from '@/lib/utils/form/comparison/getChangedValues';
import { normalizeOptionalText } from '@/lib/utils/form/normalizeOptionalText';
import type { UpdateProductValues } from '../types';
import { getProductDefaultValues } from './fields';

type GetProductUpdateChangesArgs = {
  formValue: UpdateProductValues;
  product: ProductGroupDetails;
};

const normalizeUpdateProductFormData = (
  data: UpdateProductValues
): UpdateProductGroupFieldData => ({
  categoryId: data.category?.id,
  description: normalizeOptionalText(data.description) ?? null,
  name: data.name.trim(),
});

export const getProductUpdateChanges = ({
  formValue,
  product,
}: GetProductUpdateChangesArgs) =>
  getChangedValues({
    initialData: normalizeUpdateProductFormData(
      getProductDefaultValues(product)
    ),
    submitData: normalizeUpdateProductFormData(formValue),
  });
