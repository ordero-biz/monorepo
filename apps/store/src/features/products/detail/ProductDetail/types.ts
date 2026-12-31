import type { VARIANT_STATUS_FILTER } from '@/lib/domain/products/constants';
import type {
  ProductGroupDetails,
  ProductVariant,
} from '@/lib/domain/products/types';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';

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
  onDeleted?: () => Promise<void> | void;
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

export type ActivateProductVariantDialogProps = {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  productId: number;
  variant: ProductVariant;
};

export type ActivateProductVariantDialogTriggerProps = {
  disabled?: boolean;
  productId: number;
  variant: ProductVariant;
};

export type DeleteProductVariantDialogProps = {
  onDeleted: () => Promise<void> | void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  productId: number;
  variant: ProductVariant;
};

export type ProductVariantsSectionProps = {
  product: ProductGroupDetails;
};

export type ProductVariantListPaneProps = {
  activeVariantId?: number;
  defaultUnitOfMeasurement?: UnitOfMeasurementSelection | null;
  filteredVariants: ProductVariant[];
  onClearFilters: () => void;
  onSearchQueryChange: (query: string) => void;
  onSelectVariant: (variantId: number) => void;
  onStatusFilterChange: (status: VariantStatusFilter) => void;
  onVariantCreated: (variantId: number) => void;
  productId: number;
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
  onVariantDeleted: () => void;
  product: ProductGroupDetails;
  variant?: ProductVariant;
};

export type ProductVariantStepperProps = {
  activeIndex: number;
  onStepVariant: (direction: -1 | 1) => void;
  totalCount: number;
};

export type ProductVariantDraftActionsProps = {
  actionsTriggerId: string;
  isEditing: boolean;
  isProductDraft: boolean;
  onEdit: () => void;
  onVariantDeleted: () => void;
  productId: number;
  variant: ProductVariant;
};

export type ProductVariantSummaryProps = {
  categoryName: string;
  variant: ProductVariant;
};
