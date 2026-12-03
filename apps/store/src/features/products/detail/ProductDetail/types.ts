import type { ProductGroup } from '@/lib/domain/products/types';

export type ProductDetailProps = {
  initialVariantId?: string;
  productId: string;
};

export type ProductDetailHeaderProps = {
  product: ProductGroup;
};

export type ProductDetailsCardProps = {
  onUpdated: () => Promise<void> | void;
  product: ProductGroup;
};

export type ActivateProductDialogProps = {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  product: ProductGroup;
};

export type ActivateProductDialogTriggerProps = {
  product: ProductGroup;
};
