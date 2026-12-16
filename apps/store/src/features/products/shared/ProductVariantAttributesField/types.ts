import type { AttributeDropdown } from '@/lib/domain/attributes/types';
import type { ProductVariantAttributesUpdate } from '../EditProductVariantAttributesDialog';

export type ProductVariantAttributesFieldProps = {
  allowMultipleValuesPerAttribute?: boolean;
  attributes: AttributeDropdown[];
  attributeValueIds: number[];
  errorText?: string;
  onDialogOpenChange?: (open: boolean) => void;
  onUpdate: (update: ProductVariantAttributesUpdate) => void;
  productVariantName: string;
};
