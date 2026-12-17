import type { ProductVariant } from '@/lib/domain/products/types';
import type { UpdateProductVariantValues } from '../types';

export const getProductVariantDefaultValues = (
  variant: ProductVariant
): UpdateProductVariantValues => ({
  attributeValueIds: variant.productVariantAttributeValues.map(
    ({ attributeValue }) => attributeValue.id
  ),
  barcode: variant.barcode,
  description: variant.description ?? '',
  name: variant.name,
  sku: variant.sku,
});
