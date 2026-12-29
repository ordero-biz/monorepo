import type { AsyncComboboxSingleProps } from '@/lib/components/AsyncCombobox';
import type { SupplySupplierSelection } from '../types';

export type SuppliersAsyncComboboxProps = Omit<
  AsyncComboboxSingleProps<SupplySupplierSelection>,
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
