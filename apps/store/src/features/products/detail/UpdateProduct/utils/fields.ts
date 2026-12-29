import type { ProductGroupDetails } from '@/lib/domain/products/types';
import type { UpdateProductValues } from '../types';

export const getProductDefaultValues = (
  product: ProductGroupDetails
): UpdateProductValues => ({
  category: {
    id: product.category.id,
    name: product.category.name,
  },
  description: product.description ?? '',
  name: product.name,
});
