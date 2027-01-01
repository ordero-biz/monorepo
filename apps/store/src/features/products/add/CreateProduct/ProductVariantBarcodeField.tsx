import { TextField } from '@ordero/ui';
import { variantControlId } from './utils/productVariantErrorRecovery';
import { createVariantCell } from './variantCells';

export const ProductVariantBarcodeField = createVariantCell(
  'barcode',
  ({ index, ...control }) => (
    <TextField
      {...control}
      id={variantControlId(index, 'barcode')}
      aria-label={`Barcode for variant ${index + 1}`}
      invalid={Boolean(control.errorText)}
      required
      size="s"
    />
  )
);
