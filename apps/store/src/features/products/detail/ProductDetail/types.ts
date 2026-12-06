import type {
  ProductGroupDetails,
  ProductVariant,
} from '@/lib/domain/products/types';
import type { VariantStatusFilter } from './utils/filterProductVariants';

export type ProductDetailProps = {
  productId: string;
};

export type ProductDetailHeaderProps = {
  product: ProductGroupDetails;
};

export type ProductDetailsCardProps = {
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

export type ProductVariantsSectionProps = {
  product: ProductGroupDetails;
};

export type ProductVariantListPaneProps = {
  activeVariantId?: number;
  filteredVariants: ProductVariant[];
  onClearFilters: () => void;
  onSearchQueryChange: (query: string) => void;
  onSelectVariant: (variantId: number) => void;
  onStatusFilterChange: (status: VariantStatusFilter) => void;
  searchQuery: string;
  statusCounts: {
    active: number;
    all: number;
    draft: number;
  };
  statusFilter: VariantStatusFilter;
  totalCount: number;
};

export type ProductVariantDetailPaneProps = {
  activeIndex: number;
  filteredVariants: ProductVariant[];
  onBackToVariants: () => void;
  onSelectVariant: (variantId: number) => void;
  onStepVariant: (direction: -1 | 1) => void;
  product: ProductGroupDetails;
  variant?: ProductVariant;
};
