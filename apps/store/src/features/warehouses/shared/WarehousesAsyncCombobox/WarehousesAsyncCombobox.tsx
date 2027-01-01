'use client';

import { Chip } from '@ordero/ui';
import { getWarehouses } from '@/lib/client/api/warehouses';
import {
  AsyncCombobox,
  type AsyncComboboxLoadOptionsArgs,
  type AsyncComboboxLoadOptionsResult,
} from '@/lib/components/AsyncCombobox';
import { WAREHOUSE_STATUS } from '@/lib/domain/warehouses/constants';
import { warehousesQueryKeys } from '@/lib/query/warehouses/warehousesQueryKeys';
import type {
  WarehouseComboboxValue,
  WarehousesAsyncComboboxProps,
} from './types';

const loadWarehouseOptions = async ({
  page,
  pageSize,
}: AsyncComboboxLoadOptionsArgs): Promise<
  AsyncComboboxLoadOptionsResult<WarehouseComboboxValue>
> => {
  const result = await getWarehouses({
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

const getWarehouseValue = (warehouse: WarehouseComboboxValue) =>
  String(warehouse.id);
const getWarehouseLabel = (warehouse: WarehouseComboboxValue) => warehouse.name;
const renderWarehouseOption = (warehouse: WarehouseComboboxValue) => (
  <span className="flex min-w-0 items-center gap-[var(--space-1)]">
    <span className="truncate">{warehouse.name}</span>
    {warehouse.status === WAREHOUSE_STATUS.DRAFT ? (
      <Chip size="s" variant="soft">
        Draft
      </Chip>
    ) : null}
  </span>
);

export const WarehousesAsyncCombobox = ({
  'aria-describedby': ariaDescribedBy,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  autoComplete,
  autoFocus,
  defaultInputValue,
  defaultOpen,
  defaultValue,
  disabled,
  endAdornment,
  endIcon,
  errorIcon,
  errorText,
  helperIcon,
  helperText,
  id,
  inputValue,
  invalid,
  isOptionDisabled,
  label,
  multiple,
  name,
  onBlur,
  onFocus,
  onInputValueChange,
  onKeyDown,
  onListScroll,
  onOpenChange,
  onValueChange,
  open,
  placeholder,
  readOnly,
  ref,
  required,
  size,
  startAdornment,
  startIcon,
  value,
  variant,
}: WarehousesAsyncComboboxProps) => (
  <AsyncCombobox<WarehouseComboboxValue>
    aria-describedby={ariaDescribedBy}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledBy}
    autoComplete={autoComplete}
    autoFocus={autoFocus}
    defaultInputValue={defaultInputValue}
    defaultOpen={defaultOpen}
    defaultValue={defaultValue}
    disabled={disabled}
    endAdornment={endAdornment}
    endIcon={endIcon}
    errorIcon={errorIcon}
    errorText={errorText}
    helperIcon={helperIcon}
    helperText={helperText}
    id={id}
    inputValue={inputValue}
    invalid={invalid}
    isOptionDisabled={isOptionDisabled}
    label={label}
    multiple={multiple}
    name={name}
    onBlur={onBlur}
    onFocus={onFocus}
    onInputValueChange={onInputValueChange}
    onKeyDown={onKeyDown}
    onListScroll={onListScroll}
    onOpenChange={onOpenChange}
    onValueChange={(option, details) => {
      if (!option) {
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
    open={open}
    placeholder={placeholder}
    readOnly={readOnly}
    ref={ref}
    required={required}
    size={size}
    startAdornment={startAdornment}
    startIcon={startIcon}
    value={value}
    variant={variant}
    emptyText="No warehouses found"
    loadErrorText="We couldn't load warehouses right now."
    loadOptions={loadWarehouseOptions}
    loadingText="Loading warehouses..."
    pageSize={100}
    queryKey={[...warehousesQueryKeys.options(), 'combobox']}
    getOptionValue={getWarehouseValue}
    getOptionLabel={getWarehouseLabel}
    renderOption={renderWarehouseOption}
  />
);
