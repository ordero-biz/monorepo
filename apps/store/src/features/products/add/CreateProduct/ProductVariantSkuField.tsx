import { TextField } from '@ordero/ui';
import { variantControlId } from './utils/productVariantErrorRecovery';
import { createVariantCell } from './variantCells';

export const ProductVariantSkuField = createVariantCell(
  'sku',
  ({ index, ...control }) => (
    <TextField
      {...control}
      id={variantControlId(index, 'sku')}
      aria-label={`SKU for variant ${index + 1}`}
      invalid={Boolean(control.errorText)}
      required
      size="s"
    />
  )
);
