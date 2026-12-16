import { Alert, Button, Card, Combobox, Typography } from '@ordero/ui';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { ProductStatusChip } from '../../shared/ProductStatusChip';
import { UpdateProductVariantForm } from '../UpdateProductVariant';
import { ProductVariantDraftActions } from './ProductVariantDraftActions';
import { ProductVariantStepper } from './ProductVariantStepper';
import { ProductVariantSummary } from './ProductVariantSummary';
import type { ProductVariantDetailPaneProps } from './types';

export const ProductVariantDetailPane = ({
  activeIndex,
  filteredVariants,
  onBackToVariants,
  onSelectVariant,
  onStepVariant,
  onVariantDeleted,
  product,
  variant,
}: ProductVariantDetailPaneProps) => {
  const id = useId();
  const actionsTriggerId = `${id}-variant-actions`;
  const [editingVariantId, setEditingVariantId] = useState<number | null>(null);
  const variantId = variant?.id ?? null;
  const isVariantDraft = variant?.status === PRODUCT_STATUS.DRAFT;
  const isEditing =
    Boolean(variant) && isVariantDraft && editingVariantId === variantId;
  const previousEditingRef = useRef({ isEditing, variantId });

  useEffect(() => {
    const previous = previousEditingRef.current;

    if (previous.variantId !== variantId) {
      setEditingVariantId(null);
    } else if (previous.isEditing && !isEditing) {
      document.getElementById(actionsTriggerId)?.focus();
    }

    previousEditingRef.current = { isEditing, variantId };
  }, [actionsTriggerId, isEditing, variantId]);

  if (!variant) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <Typography color="text-secondary" variant="body2">
            Select a variant to view its details.
          </Typography>
        </Card.Content>
      </Card.Root>
    );
  }

  const isProductDraft = product.status === PRODUCT_STATUS.DRAFT;
  const canStep = filteredVariants.length > 1 && activeIndex >= 0;

  const handleFinishEditing = () => {
    setEditingVariantId(null);
  };

  return (
    <Card.Root variant="filled">
      <Card.Header>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-[var(--space-1-5)]">
          <div className="lg:hidden">
            <Button
              color="inherit"
              onClick={onBackToVariants}
              size="s"
              startIcon={<ArrowLeft aria-hidden="true" />}
              type="button"
              variant="text"
            >
              Back to variants ({filteredVariants.length})
            </Button>
          </div>

          {canStep && (
            <ProductVariantStepper
              activeIndex={activeIndex}
              onStepVariant={onStepVariant}
              totalCount={filteredVariants.length}
            />
          )}

          {filteredVariants.length > 1 ? (
            <div className="min-w-[14rem] flex-1 sm:max-w-[20rem] lg:hidden">
              <Combobox
                aria-label="Jump to variant"
                getOptionLabel={(option) => `${option.sku} — ${option.name}`}
                getOptionValue={(option) => String(option.id)}
                onValueChange={(nextVariant) => {
                  if (nextVariant) {
                    onSelectVariant(nextVariant.id);
                  }
                }}
                options={filteredVariants}
                placeholder="Jump to variant"
                size="s"
                value={variant}
              />
            </div>
          ) : (
            <Card.Title>{variant.name}</Card.Title>
          )}

          <ProductStatusChip status={variant.status} />
        </div>

        {isVariantDraft && (
          <ProductVariantDraftActions
            key={variant.id}
            actionsTriggerId={actionsTriggerId}
            isEditing={isEditing}
            isProductDraft={isProductDraft}
            onEdit={() => setEditingVariantId(variant.id)}
            onVariantDeleted={onVariantDeleted}
            productId={product.id}
            variant={variant}
          />
        )}
      </Card.Header>

      <Card.Content>
        <div className="flex flex-col gap-[var(--space-2)]">
          {isVariantDraft && !isEditing && (
            <Alert severity="neutral" variant="soft">
              <strong>Draft.</strong>{' '}
              {isProductDraft
                ? 'Activate the product first before activating this variant.'
                : 'This variant cannot be supplied or sold until you activate it.'}
            </Alert>
          )}

          {isEditing ? (
            <div id={`${id}-variant-editor`}>
              <UpdateProductVariantForm
                key={variant.id}
                onCancel={handleFinishEditing}
                onUpdated={handleFinishEditing}
                productId={product.id}
                variant={variant}
              />
            </div>
          ) : (
            <ProductVariantSummary
              categoryName={product.category.name}
              variant={variant}
            />
          )}
        </div>
      </Card.Content>
    </Card.Root>
  );
};
