import type { VARIANT_STATUS_FILTER } from '@/lib/domain/products/constants';
import type {
  ProductGroupDetails,
  ProductVariant,
} from '@/lib/domain/products/types';

export type VariantStatusFilter =
  (typeof VARIANT_STATUS_FILTER)[keyof typeof VARIANT_STATUS_FILTER];

export type VariantStatusCounts = {
  active: number;
  all: number;
  draft: number;
};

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
  statusCounts: VariantStatusCounts;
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
