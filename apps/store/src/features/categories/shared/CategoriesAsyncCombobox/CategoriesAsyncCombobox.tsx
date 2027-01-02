'use client';

import { Chip } from '@ordero/ui';
import { useCallback, useMemo } from 'react';
import { getCategories } from '@/lib/client/api/categories';
import {
  AsyncCombobox,
  type AsyncComboboxLoadOptionsArgs,
  type AsyncComboboxLoadOptionsResult,
} from '@/lib/components/AsyncCombobox';
import { CATEGORY_STATUS } from '@/lib/domain/categories/constants';
import { categoriesQueryKeys } from '@/lib/query/categories/categoriesQueryKeys';
import type {
  CategoriesAsyncComboboxProps,
  CategoryComboboxOption,
  CategoryComboboxValue,
} from './types';

const noParentOption: CategoryComboboxOption = {
  id: null,
  name: 'No parent category',
};
const noParentOptions = [noParentOption];
const getCategoryValue = (category: CategoryComboboxOption) =>
  category.id === null ? '' : String(category.id);
const getCategoryLabel = (category: CategoryComboboxOption) => category.name;
const renderCategoryOption = (category: CategoryComboboxOption) => (
  <span className="flex min-w-0 items-center gap-[var(--space-1)]">
    <span className="truncate">{category.name}</span>
    {category.status === CATEGORY_STATUS.DRAFT ? (
      <Chip size="s" variant="soft">
        Draft
      </Chip>
    ) : null}
  </span>
);

const loadCategoryOptions = async ({
  page,
  pageSize,
}: AsyncComboboxLoadOptionsArgs): Promise<
  AsyncComboboxLoadOptionsResult<CategoryComboboxValue>
> => {
  const result = await getCategories({
    page,
    size: pageSize,
    sort: ['name,asc'],
  });

  if (!result.ok) {
    throw result.error;
  }

  return {
    nextPage: page < result.data.page.totalPages ? page + 1 : undefined,
    options: result.data.content.map(({ id, name, status }) => ({
      id,
      name,
      status,
    })),
  };
};

export const CategoriesAsyncCombobox = (
  props: CategoriesAsyncComboboxProps
) => {
  const disabledCategoryIds = useMemo(
    () => new Set(props.disabledCategoryIds),
    [props.disabledCategoryIds]
  );
  const isOptionDisabled = useCallback(
    (option: CategoryComboboxOption) =>
      option.id !== null && disabledCategoryIds.has(option.id),
    [disabledCategoryIds]
  );

  const commonProps = {
    'aria-describedby': props['aria-describedby'],
    'aria-label': props['aria-label'],
    'aria-labelledby': props['aria-labelledby'],
    autoComplete: props.autoComplete,
    autoFocus: props.autoFocus,
    defaultInputValue: props.defaultInputValue,
    defaultOpen: props.defaultOpen,
    disabled: props.disabled,
    endAdornment: props.endAdornment,
    endIcon: props.endIcon,
    errorIcon: props.errorIcon,
    errorText: props.errorText,
    helperIcon: props.helperIcon,
    helperText: props.helperText,
    id: props.id,
    inputValue: props.inputValue,
    invalid: props.invalid,
    label: props.label,
    name: props.name,
    onBlur: props.onBlur,
    onFocus: props.onFocus,
    onInputValueChange: props.onInputValueChange,
    onKeyDown: props.onKeyDown,
    onListScroll: props.onListScroll,
    onOpenChange: props.onOpenChange,
    open: props.open,
    placeholder: props.placeholder,
    readOnly: props.readOnly,
    ref: props.ref,
    required: props.required,
    size: props.size,
    startAdornment: props.startAdornment,
    startIcon: props.startIcon,
    variant: props.variant,
    emptyText: 'No categories found',
    getOptionLabel: getCategoryLabel,
    getOptionValue: getCategoryValue,
    renderOption: renderCategoryOption,
    isOptionDisabled,
    loadErrorText: "We couldn't load categories right now.",
    loadingText: 'Loading categories...',
    loadOptions: loadCategoryOptions,
    pageSize: 100,
    queryKey: [...categoriesQueryKeys.options(), 'combobox'],
  };

  if (props.multiple) {
    return (
      <AsyncCombobox<CategoryComboboxValue>
        {...commonProps}
        multiple
        value={props.value}
        defaultValue={props.defaultValue}
        onValueChange={props.onValueChange}
      />
    );
  }

  const { allowNoParent, defaultValue, onValueChange, value } = props;

  return (
    <AsyncCombobox<CategoryComboboxOption>
      {...commonProps}
      multiple={false}
      staticOptions={allowNoParent ? noParentOptions : undefined}
      value={value === null && allowNoParent ? noParentOption : value}
      defaultValue={
        defaultValue === null && allowNoParent ? noParentOption : defaultValue
      }
      onValueChange={(option, details) => {
        if (!option || option.id === null) {
          onValueChange?.(null, details);
          return;
        }
        if (option.status !== undefined) {
          onValueChange?.(
            { id: option.id, name: option.name, status: option.status },
            details
          );
        }
      }}
    />
  );
};
