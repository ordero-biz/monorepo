import { FieldLabel, Textarea } from '@ordero/ui';
import { memo } from 'react';
import { ProductImageDropzone } from './ProductImageDropzone';
import { ProductVariantAttributes } from './ProductVariantAttributes';
import type { ProductVariantDetailsProps } from './types';

import { variantControlId } from './utils/productVariantErrorRecovery';
import { createVariantCell } from './variantCells';

const Description = createVariantCell(
  'description',
  ({ index, ...control }) => (
    <Textarea
      {...control}
      id={variantControlId(index, 'description')}
      label="Description"
      invalid={Boolean(control.errorText)}
      rows={3}
      resize="none"
    />
  )
);

export const ProductVariantDetails = memo(
  (props: ProductVariantDetailsProps) => {
    const { cells, variantIndex } = props;

    return (
      <div className="grid items-start gap-[var(--space-3)] md:grid-cols-[minmax(0,1fr)_var(--space-20)]">
        <div className="flex min-w-0 flex-col gap-[var(--space-2)]">
          <ProductVariantAttributes {...props} />
          <Description
            {...cells}
            index={variantIndex}
            clientId={String(variantIndex)}
          />
        </div>
        <div className="flex w-[var(--space-20)] flex-col gap-[var(--space-0-5)]">
          <FieldLabel as="span">Variant image</FieldLabel>
          <ProductImageDropzone
            titleId={`product-variant-${variantIndex}-add-image-title`}
          />
        </div>
      </div>
    );
  }
);

ProductVariantDetails.displayName = 'ProductVariantDetails';
