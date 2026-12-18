import type { ProductGroupDetails } from '@/lib/domain/products/types';

export type DeleteProductDialogProps = {
  onDeleted?: () => Promise<void> | void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  product: ProductGroupDetails;
};
