import { Select } from '@ordero/ui';
import { createContext, use } from 'react';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductStatus } from '@/lib/domain/products/types';
import { variantControlId } from './utils/productVariantErrorRecovery';
import { canSetVariantStatus } from './utils/validations';
import { createVariantCell } from './variantCells';

export const ProductStatusContext = createContext<ProductStatus>(
  PRODUCT_STATUS.DRAFT
);
const getOptions = (productStatus: ProductStatus) => {
  const disabled = !canSetVariantStatus(productStatus, PRODUCT_STATUS.ACTIVE);
  return [
    { label: 'Draft', value: PRODUCT_STATUS.DRAFT },
    {
      label: 'Active',
      description: disabled
        ? 'Product is Draft. Change its status in Product details.'
        : undefined,
      value: PRODUCT_STATUS.ACTIVE,
      disabled,
    },
  ];
};
const options = {
  DRAFT: getOptions(PRODUCT_STATUS.DRAFT),
  ACTIVE: getOptions(PRODUCT_STATUS.ACTIVE),
};
export const ProductVariantStatusField = createVariantCell(
  'status',
  ({ index, onValueChange, ...control }) => {
    const productStatus = use(ProductStatusContext);

    const changeStatus = (value: string | null) => {
      if (canSetVariantStatus(productStatus, value)) onValueChange(value);
    };
    return (
      <Select
        {...control}
        id={variantControlId(index, 'status')}
        aria-label={`Status for variant ${index + 1}`}
        options={options[productStatus]}
        onValueChange={changeStatus}
        invalid={Boolean(control.errorText)}
        required
        size="s"
        width="full"
      />
    );
  }
);
