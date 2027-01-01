import { ProductUnitOfMeasurementCombobox } from '../../shared/ProductUnitOfMeasurementCombobox';
import { variantControlId } from './utils/productVariantErrorRecovery';
import { createVariantCell } from './variantCells';

export const ProductVariantUnitOfMeasurementField = createVariantCell(
  'unitOfMeasurement',
  ({ index, ...control }) => (
    <ProductUnitOfMeasurementCombobox
      {...control}
      id={variantControlId(index, 'unitOfMeasurement')}
      aria-label={`Unit of measurement for variant ${index + 1}`}
      invalid={Boolean(control.errorText)}
      placeholder="Select unit"
      required
      size="s"
    />
  )
);
