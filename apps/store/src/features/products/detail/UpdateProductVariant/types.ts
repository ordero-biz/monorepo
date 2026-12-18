import type { ProductVariant } from '@/lib/domain/products/types';

export type UpdateProductVariantValues = {
  attributeValueIds: number[];
  barcode: string;
  description: string;
  name: string;
  sku: string;
};

export type UpdateProductVariantFormProps = {
  onCancel: () => void;
  onUpdated: () => Promise<void> | void;
  productId: number;
  variant: ProductVariant;
};
