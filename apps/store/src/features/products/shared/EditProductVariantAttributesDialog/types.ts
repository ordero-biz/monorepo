import type { AttributeDropdown } from '@/lib/domain/attributes/types';

export type ProductVariantAttributesUpdate = {
  attributeValueIds: number[];
  attributes: AttributeDropdown[];
};

export type EditProductVariantAttributesDialogProps = {
  allowMultipleValuesPerAttribute: boolean;
  attributeValueIds: number[];
  attributes: AttributeDropdown[];
  onOpenChange: (open: boolean) => void;
  onUpdate: (values: ProductVariantAttributesUpdate) => void;
  open: boolean;
  productVariantName: string;
};
