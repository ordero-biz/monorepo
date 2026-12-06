import {
  Button,
  Card,
  cn,
  IconButton,
  ImagePlaceholder,
  TextField,
  ToggleButton,
  Typography,
} from '@ordero/ui';
import { ChevronRight, Search, X } from 'lucide-react';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { ProductStatusChip } from '../../shared/ProductStatusChip';
import type { ProductVariantListPaneProps } from './types';
import {
  normalizeVariantStatus,
  type VariantStatusFilter,
} from './utils/filterProductVariants';

export const ProductVariantListPane = ({
  activeVariantId,
  filteredVariants,
  onClearFilters,
  onSearchQueryChange,
  onSelectVariant,
  onStatusFilterChange,
  searchQuery,
  statusCounts,
  statusFilter,
  totalCount,
}: ProductVariantListPaneProps) => {
  const hasActiveFilters =
    Boolean(searchQuery.trim()) || statusFilter !== 'ALL';

  const handleStatusFilterChange = (value: string[]) => {
    const nextFilter = (value[0] as VariantStatusFilter | undefined) ?? 'ALL';
    onStatusFilterChange(nextFilter);
  };

  return (
    <Card.Root variant="filled">
      <Card.Header>
        <div className="flex min-w-0 flex-wrap items-center gap-[var(--space-1)]">
          <Card.Title>Variants</Card.Title>
          <Typography color="text-secondary" variant="body2">
            {totalCount}
          </Typography>
        </div>
      </Card.Header>

      <Card.Content>
        <div className="flex flex-col gap-[var(--space-2)]">
          <div className="flex flex-col gap-[var(--space-1-5)]">
            <TextField
              aria-label="Search variants"
              endAdornment={
                searchQuery ? (
                  <IconButton
                    aria-label="Clear variant search"
                    color="inherit"
                    onClick={() => onSearchQueryChange('')}
                    size="xs"
                    type="button"
                    variant="text"
                  >
                    <X aria-hidden="true" />
                  </IconButton>
                ) : undefined
              }
              onValueChange={onSearchQueryChange}
              placeholder="Search name, SKU, barcode, attribute..."
              size="s"
              startIcon={Search}
              value={searchQuery}
            />

            <ToggleButton.Group
              aria-label="Filter variants by status"
              onValueChange={handleStatusFilterChange}
              orientation="horizontal"
              size="s"
              value={[statusFilter]}
            >
              <ToggleButton.Item value="ALL">
                All ({statusCounts.all})
              </ToggleButton.Item>
              <ToggleButton.Item value={PRODUCT_STATUS.ACTIVE}>
                Active ({statusCounts.active})
              </ToggleButton.Item>
              <ToggleButton.Item value={PRODUCT_STATUS.DRAFT}>
                Draft ({statusCounts.draft})
              </ToggleButton.Item>
            </ToggleButton.Group>
          </div>

          {totalCount === 0 ? (
            <div className="rounded-[var(--radius)] bg-muted p-[var(--space-3)] text-center">
              <Typography color="text-secondary" variant="body2">
                No variants found for this product.
              </Typography>
            </div>
          ) : filteredVariants.length === 0 ? (
            <div className="flex flex-col items-center gap-[var(--space-1-5)] rounded-[var(--radius)] bg-muted p-[var(--space-3)] text-center">
              <Typography color="text-secondary" variant="body2">
                No variants match your current search or filter.
              </Typography>
              {hasActiveFilters ? (
                <Button
                  color="inherit"
                  onClick={onClearFilters}
                  size="s"
                  type="button"
                  variant="outlined"
                >
                  Clear filters
                </Button>
              ) : null}
            </div>
          ) : (
            <ul
              aria-label="Product variants"
              className="flex max-h-[34rem] flex-col overflow-y-auto rounded-[var(--radius)] border border-border"
            >
              {filteredVariants.map((variant) => {
                const isSelected = variant.id === activeVariantId;
                const status = normalizeVariantStatus(variant.status);
                const selectedBorderClassName =
                  status === PRODUCT_STATUS.ACTIVE
                    ? 'border-l-[var(--primary-main)]'
                    : 'border-l-[var(--warning-main)]';

                return (
                  <li
                    key={variant.id}
                    className="border-b border-dashed border-[var(--color-divider)] last:border-b-0"
                  >
                    <button
                      aria-current={isSelected ? 'true' : undefined}
                      className={cn(
                        'flex w-full cursor-pointer items-center gap-[var(--space-1-5)] border-l-2 border-l-transparent px-[var(--space-1-5)] py-[var(--space-1-5)] text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                        isSelected
                          ? [
                              selectedBorderClassName,
                              'bg-[var(--color-grey-8)]',
                            ]
                          : 'hover:bg-[var(--action-hover)]'
                      )}
                      onClick={() => onSelectVariant(variant.id)}
                      type="button"
                    >
                      <ImagePlaceholder name={variant.name} size="m" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <Typography variant="subtitle2">
                          <span className="block truncate">{variant.name}</span>
                        </Typography>
                        <Typography color="text-secondary" variant="caption">
                          <span className="block truncate">{variant.sku}</span>
                        </Typography>
                      </div>
                      <div className="flex shrink-0 items-center gap-[var(--space-1)]">
                        <ProductStatusChip status={status} />
                        <ChevronRight
                          aria-hidden="true"
                          className="size-[var(--space-2)] text-muted-foreground lg:hidden"
                        />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Card.Content>
    </Card.Root>
  );
};
