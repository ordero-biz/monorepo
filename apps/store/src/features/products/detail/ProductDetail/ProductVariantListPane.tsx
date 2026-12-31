import {
  Button,
  Card,
  Chip,
  cn,
  IconButton,
  ImagePlaceholder,
  TextField,
  ToggleButton,
  Typography,
} from '@ordero/ui';
import { ChevronRight, Search, X } from 'lucide-react';
import {
  PRODUCT_STATUS,
  VARIANT_STATUS_FILTER,
} from '@/lib/domain/products/constants';
import { ProductStatusChip } from '../../shared/ProductStatusChip';
import { CreateProductVariantDialogTrigger } from '../CreateProductVariant';
import type { ProductVariantListPaneProps, VariantStatusFilter } from './types';

const isVariantStatusFilter = (
  value: string | undefined
): value is VariantStatusFilter =>
  value === VARIANT_STATUS_FILTER.ALL ||
  value === PRODUCT_STATUS.ACTIVE ||
  value === PRODUCT_STATUS.DRAFT;

export const ProductVariantListPane = ({
  activeVariantId,
  defaultUnitOfMeasurement,
  filteredVariants,
  onClearFilters,
  onSearchQueryChange,
  onSelectVariant,
  onStatusFilterChange,
  onVariantCreated,
  productId,
  searchQuery,
  statusCounts,
  statusFilter,
  totalCount,
}: ProductVariantListPaneProps) => {
  const hasActiveFilters =
    Boolean(searchQuery.trim()) || statusFilter !== VARIANT_STATUS_FILTER.ALL;

  const handleStatusFilterChange = (value: string[]) => {
    const [nextValue] = value;
    onStatusFilterChange(
      isVariantStatusFilter(nextValue) ? nextValue : VARIANT_STATUS_FILTER.ALL
    );
  };

  return (
    <Card.Root variant="filled">
      <Card.Header>
        <div className="flex min-w-0 flex-wrap items-center gap-[var(--space-1)]">
          <Card.Title>Variants</Card.Title>
          <Chip size="s" variant="soft">
            {totalCount}
          </Chip>
        </div>

        <CreateProductVariantDialogTrigger
          defaultUnitOfMeasurement={defaultUnitOfMeasurement}
          onCreated={onVariantCreated}
          productId={productId}
        />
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
              placeholder="Search name, SKU, barcode, unit, attribute..."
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
              <ToggleButton.Item value={VARIANT_STATUS_FILTER.ALL}>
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
            <ul className="flex max-h-[34rem] flex-col overflow-y-auto rounded-[var(--radius)] border border-border">
              {filteredVariants.map((variant) => {
                const isSelected = variant.id === activeVariantId;

                return (
                  <li
                    key={variant.id}
                    className="border-b border-dashed border-[var(--color-divider)] last:border-b-0"
                  >
                    <button
                      aria-current={isSelected ? 'true' : undefined}
                      className={cn(
                        'flex w-full cursor-pointer items-center gap-[var(--space-1-5)] px-[var(--space-1-5)] py-[var(--space-1-5)] text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                        isSelected
                          ? 'bg-[var(--color-grey-8)]'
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
                          <span className="block truncate">
                            {`${variant.sku} · ${variant.unitOfMeasurement.symbol || variant.unitOfMeasurement.name}`}
                          </span>
                        </Typography>
                      </div>
                      <div className="flex shrink-0 items-center gap-[var(--space-1)]">
                        <ProductStatusChip status={variant.status} />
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
