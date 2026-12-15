import {
  Alert,
  Button,
  Card,
  Chip,
  Combobox,
  CopyButton,
  IconButton,
  ImagePlaceholder,
  Menu,
  Typography,
} from '@ordero/ui';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  EllipsisVertical,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { ProductStatusChip } from '../../shared/ProductStatusChip';
import { UpdateProductVariantForm } from '../UpdateProductVariant';
import { ActivateProductVariantDialogTrigger } from './ActivateProductVariantDialogTrigger';
import { DeleteProductVariantDialog } from './DeleteProductVariantDialog';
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
  const [deleteDialogVariantId, setDeleteDialogVariantId] = useState<
    number | null
  >(null);
  const variantId = variant?.id ?? null;
  const isVariantDraft = variant?.status === PRODUCT_STATUS.DRAFT;
  const isEditing =
    Boolean(variant) && isVariantDraft && editingVariantId === variantId;
  const isDeleteDialogOpen =
    Boolean(variant) && deleteDialogVariantId === variantId;
  const previousEditingRef = useRef({ isEditing, variantId });

  useEffect(() => {
    const previous = previousEditingRef.current;

    if (previous.variantId !== variantId) {
      setEditingVariantId(null);
      setDeleteDialogVariantId(null);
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
  const displayIndex = activeIndex + 1;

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

          {canStep ? (
            <div className="flex flex-wrap items-center gap-[var(--space-1)]">
              <IconButton
                aria-label="Previous variant"
                color="inherit"
                onClick={() => onStepVariant(-1)}
                size="s"
                title="Previous variant"
                type="button"
                variant="soft"
              >
                <ChevronLeft aria-hidden="true" />
              </IconButton>
              <IconButton
                aria-label="Next variant"
                color="inherit"
                onClick={() => onStepVariant(1)}
                size="s"
                title="Next variant"
                type="button"
                variant="soft"
              >
                <ChevronRight aria-hidden="true" />
              </IconButton>
              <Typography color="text-secondary" variant="caption">
                Variant {displayIndex} of {filteredVariants.length}
              </Typography>
            </div>
          ) : null}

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

        {isVariantDraft ? (
          <div className="flex min-h-[var(--button-sm-height)] shrink-0 flex-wrap items-center gap-[var(--space-1)]">
            {isEditing ? (
              <Typography color="text-secondary" variant="body2">
                Editing
              </Typography>
            ) : (
              <>
                <ActivateProductVariantDialogTrigger
                  key={`activate-${variant.id}`}
                  disabled={isProductDraft}
                  productId={product.id}
                  variant={variant}
                />

                <Menu.Root>
                  <Menu.Trigger
                    aria-label={`Actions for ${variant.name}`}
                    appearance="iconButton"
                    id={actionsTriggerId}
                    size="s"
                    title={`Actions for ${variant.name}`}
                  >
                    <EllipsisVertical aria-hidden="true" />
                  </Menu.Trigger>
                  <Menu.Portal>
                    <Menu.Positioner align="end">
                      <Menu.Popup>
                        <Menu.Item
                          onClick={() => setEditingVariantId(variant.id)}
                        >
                          <Pencil
                            aria-hidden="true"
                            className="size-[var(--icon-button-xs-icon)]"
                          />
                          Edit variant
                        </Menu.Item>
                        <Menu.Item
                          color="error"
                          onClick={() => setDeleteDialogVariantId(variant.id)}
                        >
                          <Trash2
                            aria-hidden="true"
                            className="size-[var(--icon-button-xs-icon)]"
                          />
                          Delete variant
                        </Menu.Item>
                      </Menu.Popup>
                    </Menu.Positioner>
                  </Menu.Portal>
                </Menu.Root>

                <DeleteProductVariantDialog
                  key={`delete-${variant.id}`}
                  onDeleted={onVariantDeleted}
                  onOpenChange={(nextOpen) => {
                    setDeleteDialogVariantId(nextOpen ? variant.id : null);
                  }}
                  open={isDeleteDialogOpen}
                  productId={product.id}
                  variant={variant}
                />
              </>
            )}
          </div>
        ) : null}
      </Card.Header>

      <Card.Content>
        <div className="flex flex-col gap-[var(--space-2)]">
          {isVariantDraft && !isEditing ? (
            <Alert severity="neutral" variant="soft">
              <strong>Draft.</strong>{' '}
              {isProductDraft
                ? 'Activate the product first before activating this variant.'
                : 'This variant cannot be supplied or sold until you activate it.'}
            </Alert>
          ) : null}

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
            <section
              aria-label="Variant summary"
              className="flex flex-wrap items-start gap-[var(--space-2)]"
            >
              <ImagePlaceholder name={variant.name} size="xl" />

              <div className="grid min-w-0 flex-1 items-start gap-[var(--space-2)] break-words lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
                <dl className="flex min-w-0 flex-col gap-[var(--space-1-5)]">
                  <div className="flex flex-col gap-[var(--space-2px)]">
                    <dt>
                      <Typography color="text-secondary" variant="body2">
                        Variant name
                      </Typography>
                    </dt>
                    <dd>
                      <Typography variant="subtitle1">
                        {variant.name}
                      </Typography>
                    </dd>
                  </div>

                  <div className="flex flex-col gap-[var(--space-2px)]">
                    <dt>
                      <Typography color="text-secondary" variant="body2">
                        SKU
                      </Typography>
                    </dt>
                    <dd className="flex items-center gap-[var(--space-0-5)]">
                      <Typography variant="subtitle2">{variant.sku}</Typography>
                      <CopyButton
                        copyLabel="Copy SKU"
                        size="xs"
                        value={variant.sku}
                      />
                    </dd>
                  </div>

                  <div className="flex flex-col gap-[var(--space-2px)]">
                    <dt>
                      <Typography color="text-secondary" variant="body2">
                        Barcode
                      </Typography>
                    </dt>
                    <dd className="flex items-center gap-[var(--space-0-5)]">
                      <Typography variant="subtitle2">
                        {variant.barcode}
                      </Typography>
                      <CopyButton
                        copyLabel="Copy barcode"
                        size="xs"
                        value={variant.barcode}
                      />
                    </dd>
                  </div>

                  <div className="flex flex-col gap-[var(--space-2px)]">
                    <dt>
                      <Typography color="text-secondary" variant="body2">
                        Category
                      </Typography>
                    </dt>
                    <dd className="flex flex-col gap-[var(--space-2px)]">
                      <Typography variant="subtitle2">
                        {product.category.name}
                      </Typography>
                      <Typography color="text-secondary" variant="caption">
                        Shared from product
                      </Typography>
                    </dd>
                  </div>
                </dl>

                <dl className="flex min-w-0 flex-col gap-[var(--space-1-5)]">
                  <div className="flex flex-col gap-[var(--space-2px)]">
                    <dt>
                      <Typography color="text-secondary" variant="body2">
                        Attributes
                      </Typography>
                    </dt>
                    <dd>
                      {variant.productVariantAttributeValues.length > 0 ? (
                        <div className="flex flex-wrap gap-[var(--space-1)]">
                          {variant.productVariantAttributeValues.map(
                            ({ attribute, attributeValue, id }) => (
                              <Chip key={id} size="s" variant="soft">
                                <span className="font-normal">
                                  {attribute.name}:
                                </span>{' '}
                                <span className="font-600">
                                  {attributeValue.name}
                                </span>
                              </Chip>
                            )
                          )}
                        </div>
                      ) : (
                        <Typography color="text-secondary" variant="body2">
                          No attributes assigned
                        </Typography>
                      )}
                    </dd>
                  </div>

                  <div className="flex flex-col gap-[var(--space-2px)]">
                    <dt>
                      <Typography color="text-secondary" variant="body2">
                        Description
                      </Typography>
                    </dt>
                    <dd className="whitespace-pre-wrap">
                      <Typography
                        color={
                          variant.description
                            ? 'text-primary'
                            : 'text-secondary'
                        }
                        variant="body2"
                      >
                        {variant.description || 'No description added'}
                      </Typography>
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          )}
        </div>
      </Card.Content>
    </Card.Root>
  );
};
