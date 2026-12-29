import type { AsyncComboboxSingleProps } from '@/lib/components/AsyncCombobox';
import type {
  ProductVariant,
  ProductVariantSelection,
} from '@/lib/domain/products/types';

export type ProductVariantComboboxOption = ProductVariantSelection & {
  // The initial selection can be displayed before its option loads.
  status?: ProductVariant['status'];
};

export type ProductVariantsAsyncComboboxProps = Omit<
  AsyncComboboxSingleProps<ProductVariantSelection>,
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
