import type { UpdateProductGroupFieldData } from '@/lib/client/api/products';
import type { ProductGroup } from '@/lib/domain/products/types';
import { normalizeOptionalText } from '@/lib/utils/form/normalizeOptionalText';
import type { UpdateProductValues } from '../types';

type GetProductUpdateChangesArgs = {
  formValue: UpdateProductValues;
  product: ProductGroup;
};

export const getProductUpdateChanges = ({
  formValue,
  product,
}: GetProductUpdateChangesArgs): UpdateProductGroupFieldData | null => {
  const changes: UpdateProductGroupFieldData = {};

  const normalizedInitialName = product.name.trim();
  const normalizedNextName = formValue.name.trim();

  if (normalizedNextName !== normalizedInitialName) {
    changes.name = normalizedNextName;
  }

  const nextCategoryId = formValue.category?.id ?? null;

  if (nextCategoryId !== null && nextCategoryId !== product.category.id) {
    changes.categoryId = nextCategoryId;
  }

  const normalizedInitialDescription = normalizeOptionalText(
    product.description
  );
  const normalizedNextDescription = normalizeOptionalText(
    formValue.description
  );

  if (normalizedNextDescription !== normalizedInitialDescription) {
    changes.description = normalizedNextDescription ?? null;
  }

  return Object.keys(changes).length > 0 ? changes : null;
};
