import type { UnitsOfMeasurementAsyncComboboxProps } from '@/features/units-of-measurement';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';

export type ProductUnitOfMeasurementComboboxProps = Pick<
  UnitsOfMeasurementAsyncComboboxProps,
  | 'aria-describedby'
  | 'aria-label'
  | 'aria-labelledby'
  | 'disabled'
  | 'errorText'
  | 'helperText'
  | 'id'
  | 'invalid'
  | 'label'
  | 'name'
  | 'onBlur'
  | 'placeholder'
  | 'required'
  | 'size'
> & {
  value: UnitOfMeasurementSelection | null;
  onValueChange: (unitOfMeasurement: UnitOfMeasurementSelection | null) => void;
};

export type ReviewProductUnitOfMeasurementProps = {
  unitOfMeasurement: UnitOfMeasurementSelection;
  onSelect: (unitOfMeasurement: UnitOfMeasurementSelection) => void;
  onBusyChange: (busy: boolean) => void;
};
