import { Chip, CopyButton, ImagePlaceholder, Typography } from '@ordero/ui';
import { getUnitOfMeasurementLabel } from '@/lib/domain/units-of-measurement/utils';
import type { ProductVariantSummaryProps } from './types';

export const ProductVariantSummary = ({
  categoryName,
  variant,
}: ProductVariantSummaryProps) => (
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
            <Typography variant="subtitle1">{variant.name}</Typography>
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
            <CopyButton copyLabel="Copy SKU" size="xs" value={variant.sku} />
          </dd>
        </div>

        <div className="flex flex-col gap-[var(--space-2px)]">
          <dt>
            <Typography color="text-secondary" variant="body2">
              Barcode
            </Typography>
          </dt>
          <dd className="flex items-center gap-[var(--space-0-5)]">
            <Typography variant="subtitle2">{variant.barcode}</Typography>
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
              Unit of measurement
            </Typography>
          </dt>
          <dd>
            <Typography variant="subtitle2">
              {getUnitOfMeasurementLabel(variant.unitOfMeasurement)}
            </Typography>
          </dd>
        </div>

        <div className="flex flex-col gap-[var(--space-2px)]">
          <dt>
            <Typography color="text-secondary" variant="body2">
              Category
            </Typography>
          </dt>
          <dd className="flex flex-col gap-[var(--space-2px)]">
            <Typography variant="subtitle2">{categoryName}</Typography>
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
                      <span className="font-normal">{attribute.name}:</span>{' '}
                      <span className="font-600">{attributeValue.name}</span>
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
              color={variant.description ? 'text-primary' : 'text-secondary'}
              variant="body2"
            >
              {variant.description || 'No description added'}
            </Typography>
          </dd>
        </div>
      </dl>
    </div>
  </section>
);
