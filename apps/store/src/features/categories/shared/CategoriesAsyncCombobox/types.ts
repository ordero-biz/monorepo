import type { AsyncComboboxSingleProps } from '@/lib/components/AsyncCombobox';
import type {
  Category,
  CategorySelection,
} from '@/lib/domain/categories/types';

export type CategoryComboboxValue = Pick<CategorySelection, 'id' | 'name'> & {
  status?: CategorySelection['status'];
};

export type CategoriesAsyncComboboxProps = Omit<
  AsyncComboboxSingleProps<CategorySelection>,
  | 'defaultValue'
  | 'emptyText'
  | 'getOptionLabel'
  | 'getOptionValue'
  | 'renderOption'
  | 'staticOptions'
  | 'isOptionDisabled'
  | 'loadErrorText'
  | 'loadingText'
  | 'loadOptions'
  | 'pageSize'
  | 'queryKey'
  | 'value'
> & {
  allowNoParent?: boolean;
  defaultValue?: CategoryComboboxValue | null;
  disabledCategoryIds?: readonly Category['id'][];
  value?: CategoryComboboxValue | null;
};

export type CategoryComboboxOption =
  | CategoryComboboxValue
  | {
      id: null;
      name: string;
      status?: undefined;
    };
