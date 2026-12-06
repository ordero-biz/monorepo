import {
  Alert,
  Button,
  Card,
  Chip,
  Combobox,
  CopyButton,
  IconButton,
  ImagePlaceholder,
  Typography,
} from '@ordero/ui';
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import { ProductStatusChip } from '../../shared/ProductStatusChip';
import type { ProductVariantDetailPaneProps } from './types';
import { normalizeVariantStatus } from './utils/filterProductVariants';

export const ProductVariantDetailPane = ({
  activeIndex,
  filteredVariants,
  onBackToVariants,
  onSelectVariant,
  onStepVariant,
  product,
  variant,
}: ProductVariantDetailPaneProps) => {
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

  const variantStatus = normalizeVariantStatus(variant.status);
  const isVariantDraft = variantStatus === PRODUCT_STATUS.DRAFT;
  const isProductDraft = product.status === PRODUCT_STATUS.DRAFT;
  const canStep = filteredVariants.length > 1 && activeIndex >= 0;
  const displayIndex = activeIndex + 1;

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
            <div className="min-w-[14rem] flex-1 sm:max-w-[20rem]">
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
        </div>

        <div className="flex min-h-[var(--button-sm-height)] shrink-0 items-center">
          <ProductStatusChip status={variantStatus} />
        </div>
      </Card.Header>

      <Card.Content>
        <div className="flex flex-col gap-[var(--space-2)]">
          {isVariantDraft ? (
            <Alert severity="neutral" variant="soft">
              <strong>Draft.</strong>{' '}
              {isProductDraft
                ? 'Activate the product first before activating this variant.'
                : 'This variant cannot be supplied or sold until you activate it.'}
            </Alert>
          ) : null}

          <section
            aria-label="Variant summary"
            className="flex flex-wrap items-start gap-[var(--space-2)]"
          >
            <ImagePlaceholder name={variant.name} size="xl" />

            <div className="grid min-w-0 flex-1 items-start gap-[var(--space-2)] break-words lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
              <dl className="flex min-w-0 flex-col gap-[var(--space-1-5)]">
                <div className="flex flex-col gap-[var(--space-2px)]">
                  <dt>
                    <Typography color="text-secondary" variant="caption">
                      Variant name
                    </Typography>
                  </dt>
                  <dd>
                    <Typography variant="subtitle1">{variant.name}</Typography>
                  </dd>
                </div>

                <div className="flex flex-col gap-[var(--space-2px)]">
                  <dt>
                    <Typography color="text-secondary" variant="caption">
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
                    <Typography color="text-secondary" variant="caption">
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
                    <Typography color="text-secondary" variant="caption">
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
                    <Typography color="text-secondary" variant="caption">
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
                    <Typography color="text-secondary" variant="caption">
                      Description
                    </Typography>
                  </dt>
                  <dd className="whitespace-pre-wrap">
                    <Typography
                      color={
                        variant.description ? 'text-primary' : 'text-secondary'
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
        </div>
      </Card.Content>
    </Card.Root>
  );
};
