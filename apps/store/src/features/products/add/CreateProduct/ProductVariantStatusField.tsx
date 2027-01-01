import { Select } from '@ordero/ui';
import { createContext, use } from 'react';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductStatus } from '@/lib/domain/products/types';
import { variantControlId } from './utils/productVariantErrorRecovery';
import { createVariantCell } from './variantCells';

export const ProductStatusContext = createContext<ProductStatus>(
  PRODUCT_STATUS.DRAFT
);
const getOptions = (productStatus: ProductStatus) => [
  { label: 'Draft', value: PRODUCT_STATUS.DRAFT },
  {
    label: 'Active',
    description:
      productStatus === PRODUCT_STATUS.DRAFT
        ? 'Product is Draft. Change its status in Product details.'
        : undefined,
    value: PRODUCT_STATUS.ACTIVE,
    disabled: productStatus === PRODUCT_STATUS.DRAFT,
  },
];
const options = {
  DRAFT: getOptions(PRODUCT_STATUS.DRAFT),
  ACTIVE: getOptions(PRODUCT_STATUS.ACTIVE),
};
export const ProductVariantStatusField = createVariantCell(
  'status',
  ({ index, onValueChange, ...control }) => {
    const productStatus = use(ProductStatusContext);

    const changeStatus = (value: string | null) => {
      if (
        value === PRODUCT_STATUS.DRAFT ||
        (value === PRODUCT_STATUS.ACTIVE &&
          productStatus === PRODUCT_STATUS.ACTIVE)
      )
        onValueChange(value);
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
