import { useStore } from '@tanstack/react-form';
import { memo } from 'react';
import { getFieldSubmitChangeErrorText } from '@/lib/utils/form/error/field';
import { ProductUnitOfMeasurementCombobox } from '../../shared/ProductUnitOfMeasurementCombobox';
import type { ProductVariantUnitOfMeasurementFieldProps } from './types';

export const ProductVariantUnitOfMeasurementField = memo(
  ({ form, variantIndex }: ProductVariantUnitOfMeasurementFieldProps) => {
    const submissionAttempts = useStore(
      form.store,
      (state) => state.submissionAttempts
    );

    return (
      <form.Field name={`productVariants[${variantIndex}].unitOfMeasurement`}>
        {(field) => {
          const errorText = getFieldSubmitChangeErrorText(
            field.state.meta,
            submissionAttempts
          );

          return (
            <ProductUnitOfMeasurementCombobox
              aria-label={`Unit of measurement for variant ${variantIndex + 1}`}
              errorText={errorText}
              invalid={Boolean(errorText)}
              name={field.name}
              onBlur={field.handleBlur}
              onValueChange={field.handleChange}
              placeholder="Select unit"
              required
              size="s"
              value={field.state.value}
            />
          );
        }}
      </form.Field>
    );
  }
);

ProductVariantUnitOfMeasurementField.displayName =
  'ProductVariantUnitOfMeasurementField';
