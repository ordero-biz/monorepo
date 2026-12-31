'use client';

import { Dialog } from '@ordero/ui';
import { useState } from 'react';
import { UnitsOfMeasurementAsyncCombobox } from '@/features/units-of-measurement';
import { UNIT_OF_MEASUREMENT_STATUS } from '@/lib/domain/units-of-measurement/constants';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';
import { ReviewProductUnitOfMeasurement } from './ReviewProductUnitOfMeasurement';
import type { ProductUnitOfMeasurementComboboxProps } from './types';

export const ProductUnitOfMeasurementCombobox = ({
  'aria-describedby': ariaDescribedBy,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  disabled,
  errorText,
  helperText,
  id,
  invalid,
  label,
  name,
  onBlur,
  onValueChange,
  placeholder,
  required,
  size,
  value,
}: ProductUnitOfMeasurementComboboxProps) => {
  const [unitToReview, setUnitToReview] =
    useState<UnitOfMeasurementSelection | null>(null);
  const [hasOpenedReview, setHasOpenedReview] = useState(false);
  const [open, setOpen] = useState(false);
  const [isActivating, setIsActivating] = useState(false);

  const closeReview = () => {
    setUnitToReview(null);
  };

  return (
    <>
      <UnitsOfMeasurementAsyncCombobox
        aria-describedby={ariaDescribedBy}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        disabled={disabled}
        errorText={errorText}
        helperText={helperText}
        id={id}
        invalid={invalid}
        label={label}
        name={name}
        onBlur={(event) => {
          if (!unitToReview) onBlur?.(event);
        }}
        onOpenChange={setOpen}
        onValueChange={(unit, details) => {
          if (unit && unit.status !== UNIT_OF_MEASUREMENT_STATUS.ACTIVE) {
            details.cancel();
            setOpen(false);
            setHasOpenedReview(true);
            setUnitToReview(unit);
            return;
          }
          onValueChange(unit);
        }}
        open={open}
        placeholder={placeholder}
        required={required}
        size={size}
        value={value}
      />
      {(hasOpenedReview || Boolean(unitToReview)) && (
        <Dialog.Root
          open={Boolean(unitToReview)}
          onOpenChange={(nextOpen) => {
            if (!nextOpen && !isActivating) closeReview();
          }}
        >
          <Dialog.Portal>
            <Dialog.Backdrop />
            <Dialog.Viewport>
              <Dialog.Popup size="xs">
                {unitToReview && (
                  <ReviewProductUnitOfMeasurement
                    key={unitToReview.id}
                    unitOfMeasurement={unitToReview}
                    onBusyChange={setIsActivating}
                    onSelect={(unit) => {
                      onValueChange(unit);
                      closeReview();
                    }}
                  />
                )}
              </Dialog.Popup>
            </Dialog.Viewport>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </>
  );
};
