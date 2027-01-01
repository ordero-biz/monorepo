import { TextField } from '@ordero/ui';
import { variantControlId } from './utils/productVariantErrorRecovery';
import { createVariantCell } from './variantCells';

export const ProductVariantNameField = createVariantCell(
  'name',
  ({ index, ...control }) => (
    <TextField
      {...control}
      id={variantControlId(index, 'name')}
      aria-label={`Variant name for variant ${index + 1}`}
      invalid={Boolean(control.errorText)}
      required
      size="s"
    />
  )
);
