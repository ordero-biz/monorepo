import { Alert, Button, Card, Typography } from '@ordero/ui';
import { useId, useState } from 'react';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { useRestoreFocus } from '@/lib/hooks/accessibility/useRestoreFocus';
import { ProductImagePlaceholder } from '../../shared/ProductImagePlaceholder';
import { ProductStatusChip } from '../../shared/ProductStatusChip';
import { UpdateProductForm } from '../UpdateProduct';
import { ActivateProductDialogTrigger } from './ActivateProductDialogTrigger';
import type { ProductDetailsCardProps } from './types';

export const ProductDetailsCard = ({
  onUpdated,
  product,
}: ProductDetailsCardProps) => {
  const id = useId();
  const [isEditing, setIsEditing] = useState(false);
  const editButtonRef = useRestoreFocus(isEditing);

  const isDraft = product.status === PRODUCT_STATUS.DRAFT;
  const variantCount = product.productVariants?.length;

  const handleFinishEditing = () => {
    setIsEditing(false);
  };

  const handleUpdated = async () => {
    setIsEditing(false);
    await onUpdated();
  };

  return (
    <section aria-labelledby={`${id}-title`}>
      <Card.Root variant="filled">
        <Card.Header>
          <div className="flex min-h-[var(--button-sm-height)] min-w-0 flex-wrap items-center gap-[var(--space-1-5)]">
            <Card.Title id={`${id}-title`}>Product details</Card.Title>
            {product.status ? (
              <ProductStatusChip status={product.status} />
            ) : null}
            {variantCount !== undefined ? (
              <Typography color="text-secondary" variant="body2">
                {variantCount} {variantCount === 1 ? 'variant' : 'variants'}
              </Typography>
            ) : null}
          </div>

          {isDraft ? (
            <div className="flex min-h-[var(--button-sm-height)] flex-wrap items-center gap-[var(--space-1-5)]">
              {isEditing ? (
                <Typography color="text-secondary" variant="body2">
                  Editing
                </Typography>
              ) : (
                <>
                  <Button
                    aria-controls={`${id}-editor`}
                    aria-expanded={isEditing}
                    color="primary"
                    onClick={() => setIsEditing(true)}
                    ref={editButtonRef}
                    size="s"
                    type="button"
                    variant="text"
                  >
                    Edit details
                  </Button>
                  <ActivateProductDialogTrigger product={product} />
                </>
              )}
            </div>
          ) : null}
        </Card.Header>

        <Card.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            {isDraft && !isEditing ? (
              <Alert severity="neutral" variant="soft">
                <strong>Draft.</strong> This product cannot be supplied or sold,
                and its variants must remain Draft until you activate it.
              </Alert>
            ) : null}

            {isEditing ? (
              <div id={`${id}-editor`}>
                <UpdateProductForm
                  onCancel={handleFinishEditing}
                  onUpdated={handleUpdated}
                  product={product}
                />
              </div>
            ) : (
              <section
                aria-label="Product summary"
                className="flex flex-wrap items-start gap-[var(--space-2)]"
              >
                <ProductImagePlaceholder />
                <div className="grid min-w-0 flex-1 items-start gap-[var(--space-3)] break-words lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
                  <dl className="flex min-w-0 flex-col gap-[var(--space-2)]">
                    <div className="flex flex-col gap-[var(--space-0-5)]">
                      <dt className="text-[length:var(--caption-size-desktop)] leading-[var(--caption-line-height-desktop)] text-muted-foreground">
                        Product name
                      </dt>
                      <dd>
                        <Typography variant="subtitle1">
                          {product.name}
                        </Typography>
                      </dd>
                    </div>
                    <div className="flex flex-col gap-[var(--space-0-5)]">
                      <dt className="text-[length:var(--caption-size-desktop)] leading-[var(--caption-line-height-desktop)] text-muted-foreground">
                        Category
                      </dt>
                      <dd className="flex flex-col gap-[var(--space-0-5)]">
                        <Typography variant="subtitle2">
                          {product.category.name}
                        </Typography>
                        <Typography color="text-secondary" variant="caption">
                          Shared across all variants
                        </Typography>
                      </dd>
                    </div>
                  </dl>

                  <dl className="min-w-0">
                    <div className="flex flex-col gap-[var(--space-0-5)]">
                      <dt className="text-[length:var(--caption-size-desktop)] leading-[var(--caption-line-height-desktop)] text-muted-foreground">
                        Description
                      </dt>
                      <dd className="whitespace-pre-wrap text-[length:var(--body2-size-desktop)] leading-[var(--body2-line-height-desktop)]">
                        {product.description || (
                          <span className="text-muted-foreground">
                            No description added
                          </span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>
              </section>
            )}
          </div>
        </Card.Content>
      </Card.Root>
    </section>
  );
};
