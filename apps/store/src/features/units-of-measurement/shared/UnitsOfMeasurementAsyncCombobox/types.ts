import type { AsyncComboboxSingleProps } from '@/lib/components/AsyncCombobox';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';

export type UnitsOfMeasurementAsyncComboboxProps = Omit<
  AsyncComboboxSingleProps<UnitOfMeasurementSelection>,
  | 'emptyText'
  | 'loadErrorText'
  | 'loadingText'
  | 'loadOptions'
  | 'pageSize'
  | 'queryKey'
  | 'getOptionValue'
  | 'getOptionLabel'
  | 'renderOption'
>;
