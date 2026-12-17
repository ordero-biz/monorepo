import { cn } from '@ordero/ui';
import { useMemo, useState } from 'react';
import { VARIANT_STATUS_FILTER } from '@/lib/domain/products/constants';
import type { ProductVariant } from '@/lib/domain/products/types';
import { useSelectedProductVariant } from './hooks/useSelectedProductVariant';
import { ProductVariantDetailPane } from './ProductVariantDetailPane';
import { ProductVariantListPane } from './ProductVariantListPane';
import type { ProductVariantsSectionProps, VariantStatusFilter } from './types';
import {
  filterProductVariants,
  getVariantStatusCounts,
} from './utils/filterProductVariants';

const EMPTY_VARIANTS: ProductVariant[] = [];

export const ProductVariantsSection = ({
  product,
}: ProductVariantsSectionProps) => {
  const variants = product.productVariants ?? EMPTY_VARIANTS;
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<VariantStatusFilter>(
    VARIANT_STATUS_FILTER.ALL
  );

  const statusCounts = useMemo(
    () => getVariantStatusCounts(variants),
    [variants]
  );

  const filteredVariants = useMemo(
    () =>
      filterProductVariants({
        searchQuery,
        statusFilter,
        variants,
      }),
    [searchQuery, statusFilter, variants]
  );

  const {
    activeVariant,
    clearVariantSelection,
    hasExplicitSelection,
    selectVariant,
  } = useSelectedProductVariant({
    filteredVariants,
  });

  const activeIndex = activeVariant
    ? filteredVariants.findIndex((variant) => variant.id === activeVariant.id)
    : -1;

  const handleStepVariant = (direction: -1 | 1) => {
    if (filteredVariants.length <= 1 || activeIndex < 0) {
      return;
    }

    const nextIndex =
      (activeIndex + direction + filteredVariants.length) %
      filteredVariants.length;
    const nextVariant = filteredVariants[nextIndex];

    if (nextVariant) {
      selectVariant(nextVariant.id, { replace: true });
    }
  };

  const handleClearFilters = () => {
    setSearchQuery('');
    setStatusFilter(VARIANT_STATUS_FILTER.ALL);
  };

  const handleVariantCreated = (variantId: number) => {
    handleClearFilters();
    selectVariant(variantId, { replace: true });
  };

  return (
    <div className="grid grid-cols-12 items-start gap-[var(--space-2)]">
      <section
        aria-label="Product variants"
        className={cn(
          'col-span-12 lg:col-span-4',
          hasExplicitSelection ? 'hidden lg:block' : 'block'
        )}
      >
        <ProductVariantListPane
          activeVariantId={activeVariant?.id}
          filteredVariants={filteredVariants}
          onClearFilters={handleClearFilters}
          onSearchQueryChange={setSearchQuery}
          onSelectVariant={selectVariant}
          onStatusFilterChange={setStatusFilter}
          onVariantCreated={handleVariantCreated}
          productId={product.id}
          searchQuery={searchQuery}
          statusCounts={statusCounts}
          statusFilter={statusFilter}
          totalCount={variants.length}
        />
      </section>

      {variants.length > 0 ? (
        <section
          aria-label="Selected variant details"
          className={cn(
            'col-span-12 lg:col-span-8',
            hasExplicitSelection ? 'block' : 'hidden lg:block'
          )}
        >
          <ProductVariantDetailPane
            activeIndex={activeIndex}
            filteredVariants={filteredVariants}
            onBackToVariants={clearVariantSelection}
            onSelectVariant={(variantId) =>
              selectVariant(variantId, { replace: true })
            }
            onStepVariant={handleStepVariant}
            onVariantDeleted={clearVariantSelection}
            product={product}
            variant={activeVariant}
          />
        </section>
      ) : null}
    </div>
  );
};
