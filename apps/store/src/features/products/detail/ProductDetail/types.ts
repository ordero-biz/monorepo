import type { ProductGroupDetails } from '@/lib/domain/products/types';

export type ProductDetailProps = {
  productId: string;
};

export type ProductDetailHeaderProps = {
  product: ProductGroupDetails;
};

export type ProductDetailsCardProps = {
  onUpdated: () => Promise<void> | void;
  product: ProductGroupDetails;
};

export type ActivateProductDialogProps = {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  product: ProductGroupDetails;
};

export type ActivateProductDialogTriggerProps = {
  product: ProductGroupDetails;
};
