import type { AsyncComboboxSingleProps } from '@/lib/components/AsyncCombobox';
import type { WarehouseSelection } from '@/lib/domain/warehouses/types';

export type WarehouseComboboxValue = Pick<WarehouseSelection, 'id' | 'name'> & {
  status?: WarehouseSelection['status'];
};

export type WarehousesAsyncComboboxProps = Omit<
  AsyncComboboxSingleProps<WarehouseSelection>,
  | 'defaultValue'
  | 'emptyText'
  | 'isOptionDisabled'
  | 'loadErrorText'
  | 'loadingText'
  | 'loadOptions'
  | 'pageSize'
  | 'queryKey'
  | 'getOptionValue'
  | 'getOptionLabel'
  | 'renderOption'
  | 'staticOptions'
  | 'value'
> & {
  defaultValue?: WarehouseComboboxValue | null;
  isOptionDisabled?: (warehouse: WarehouseComboboxValue) => boolean;
  value?: WarehouseComboboxValue | null;
};
