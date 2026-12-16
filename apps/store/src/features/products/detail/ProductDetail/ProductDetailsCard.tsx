import {
  Alert,
  Button,
  Card,
  ImagePlaceholder,
  Menu,
  Typography,
} from '@ordero/ui';
import { EllipsisVertical, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { useRestoreFocus } from '@/lib/hooks/accessibility/useRestoreFocus';
import { ProductStatusChip } from '../../shared/ProductStatusChip';
import { DeleteProductDialog } from '../DeleteProduct';
import { UpdateProductForm } from '../UpdateProduct';
import { ActivateProductDialogTrigger } from './ActivateProductDialogTrigger';
import type { ProductDetailsCardProps } from './types';

export const ProductDetailsCard = ({
  onDeleted,
  product,
}: ProductDetailsCardProps) => {
  const id = useId();
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const editButtonRef = useRestoreFocus(isEditing);

  const isDraft = product.status === PRODUCT_STATUS.DRAFT;
  const variantCount = product.productVariants?.length;

  const handleFinishEditing = () => {
    setIsEditing(false);
  };

  return (
    <section aria-labelledby={`${id}-title`}>
      <Card.Root variant="filled">
        <Card.Header>
          <div className="flex min-h-[var(--button-sm-height)] min-w-0 flex-wrap items-center gap-[var(--space-1-5)]">
            <Card.Title id={`${id}-title`}>Product details</Card.Title>
            <ProductStatusChip status={product.status} />
            {variantCount !== undefined ? (
              <Typography color="text-secondary" variant="body2">
                {variantCount} {variantCount === 1 ? 'variant' : 'variants'}
              </Typography>
            ) : null}
          </div>

          {isDraft ? (
            <div className="flex min-h-[var(--button-sm-height)] flex-wrap items-center gap-[var(--space-1)]">
              {isEditing ? (
                <Typography color="text-secondary" variant="body2">
                  Editing
                </Typography>
              ) : (
                <>
                  <Button
                    aria-controls={`${id}-editor`}
                    aria-expanded={isEditing}
                    color="inherit"
                    onClick={() => setIsEditing(true)}
                    ref={editButtonRef}
                    size="s"
                    type="button"
                    variant="outlined"
                  >
                    Edit
                  </Button>

                  <ActivateProductDialogTrigger product={product} />

                  <Menu.Root>
                    <Menu.Trigger
                      aria-label={`Actions for ${product.name}`}
                      appearance="iconButton"
                      size="s"
                      title={`Actions for ${product.name}`}
                    >
                      <EllipsisVertical aria-hidden="true" />
                    </Menu.Trigger>
                    <Menu.Portal>
                      <Menu.Positioner align="end">
                        <Menu.Popup>
                          <Menu.Item
                            color="error"
                            onClick={() => setIsDeleteDialogOpen(true)}
                          >
                            <Trash2
                              aria-hidden="true"
                              className="size-[var(--icon-button-xs-icon)]"
                            />
                            Delete product
                          </Menu.Item>
                        </Menu.Popup>
                      </Menu.Positioner>
                    </Menu.Portal>
                  </Menu.Root>

                  <DeleteProductDialog
                    onDeleted={onDeleted}
                    onOpenChange={setIsDeleteDialogOpen}
                    open={isDeleteDialogOpen}
                    product={product}
                  />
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
                  onUpdated={handleFinishEditing}
                  product={product}
                />
              </div>
            ) : (
              <section
                aria-label="Product summary"
                className="flex flex-wrap items-start gap-[var(--space-2)]"
              >
                <ImagePlaceholder name={product.name} size="xl" />
                <div className="grid min-w-0 flex-1 items-start gap-[var(--space-3)] break-words lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
                  <dl className="flex min-w-0 flex-col gap-[var(--space-2)]">
                    <div className="flex flex-col gap-[var(--space-0-5)]">
                      <dt>
                        <Typography color="text-secondary" variant="body2">
                          Product name
                        </Typography>
                      </dt>
                      <dd>
                        <Typography variant="subtitle1">
                          {product.name}
                        </Typography>
                      </dd>
                    </div>
                    <div className="flex flex-col gap-[var(--space-0-5)]">
                      <dt>
                        <Typography color="text-secondary" variant="body2">
                          Category
                        </Typography>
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
                      <dt>
                        <Typography color="text-secondary" variant="body2">
                          Description
                        </Typography>
                      </dt>
                      <dd className="whitespace-pre-wrap">
                        <Typography
                          color={
                            product.description
                              ? 'text-primary'
                              : 'text-secondary'
                          }
                          variant="body2"
                        >
                          {product.description || 'No description added'}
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
    </section>
  );
};
