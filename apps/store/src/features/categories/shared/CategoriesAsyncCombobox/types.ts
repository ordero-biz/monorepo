import type {
  AsyncComboboxMultipleProps,
  AsyncComboboxSingleProps,
} from '@/lib/components/AsyncCombobox';
import type {
  Category,
  CategorySelection,
} from '@/lib/domain/categories/types';

export type CategoryComboboxValue = Pick<CategorySelection, 'id' | 'name'> & {
  status?: CategorySelection['status'];
};

type CategoryOwnedProps =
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
  | 'queryKey';

type CategoryOptionsProps = {
  disabledCategoryIds?: readonly Category['id'][];
};

export type CategoriesAsyncComboboxSingleProps = Omit<
  AsyncComboboxSingleProps<CategorySelection>,
  CategoryOwnedProps | 'defaultValue' | 'value'
> &
  CategoryOptionsProps & {
    allowNoParent?: boolean;
    defaultValue?: CategoryComboboxValue | null;
    value?: CategoryComboboxValue | null;
  };

export type CategoriesAsyncComboboxMultipleProps = Omit<
  AsyncComboboxMultipleProps<CategoryComboboxValue>,
  CategoryOwnedProps
> &
  CategoryOptionsProps;

export type CategoriesAsyncComboboxProps =
  | CategoriesAsyncComboboxSingleProps
  | CategoriesAsyncComboboxMultipleProps;

export type CategoryComboboxOption =
  | CategoryComboboxValue
  | {
      id: null;
      name: string;
      status?: undefined;
    };
