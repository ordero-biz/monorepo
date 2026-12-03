import type { CategorySelection } from '@/lib/domain/categories/types';
import type { ProductGroup } from '@/lib/domain/products/types';

export type UpdateProductValues = {
  category: CategorySelection | null;
  description: string;
  name: string;
};

export type UpdateProductFormProps = {
  onCancel: () => void;
  onUpdated: () => Promise<void> | void;
  product: ProductGroup;
};
