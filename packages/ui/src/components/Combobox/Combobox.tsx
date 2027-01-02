'use client';

import { Combobox as ComboboxPrimitive } from '@base-ui/react/combobox';
import { Field } from '@base-ui/react/field';
import { Check, ChevronDown } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Chip } from '@/ui/components/Chip';
import { FieldHelperText } from '@/ui/components/FieldHelperText';
import { FieldLabel } from '@/ui/components/FieldLabel';
import { dropdownSurfaceClassName } from '@/ui/components/Select';
import {
  fieldFrameClassNames,
  fieldMinHeightClassNames,
  getFieldStateClassName,
} from '@/ui/lib/fieldStyles';
import { cn } from '@/ui/lib/utils';
import { ComboboxSkeletonRows } from './ComboboxSkeletonRows';
import type { ComboboxChangeEventDetails, ComboboxProps } from './types';

const adornmentClassName =
  'flex shrink-0 items-center justify-center leading-none text-[length:var(--input-value-size-desktop)] font-[var(--input-value-weight)]';

const startAdornmentClassName = 'mr-[var(--textfield-start-adornment-mr)]';

const inputContainerClassName =
  'flex min-w-0 flex-1 flex-wrap items-center gap-[var(--space-0-5)] py-[var(--space-0-5)]';

const inputClassName =
  'h-[var(--input-value-line-height-desktop)] min-w-[8ch] flex-1 border-0 bg-transparent p-0 text-[length:var(--input-value-size-desktop)] leading-[var(--input-value-line-height-desktop)] font-[var(--input-value-weight)] outline-none placeholder:text-[var(--text-disabled)] disabled:cursor-not-allowed';

const triggerClassName =
  'ml-[var(--textfield-select-arrow-mr)] flex shrink-0 cursor-pointer items-center justify-center rounded-full text-[var(--text-secondary)] outline-none transition-[color,transform] data-[popup-open]:rotate-180 focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed [&_svg]:size-[var(--textfield-select-arrow-icon)]';

const popupClassName = cn(
  'flex max-h-[min(var(--available-height),320px)] flex-col overflow-hidden rounded-[var(--radius)] border border-[var(--color-grey-16)] bg-popover p-[var(--menu-list-p)] shadow-[var(--dropdown-x1)_var(--dropdown-y1)_var(--dropdown-blur1)_var(--dropdown-spread1)_var(--color-shadow-16),var(--dropdown-x2)_var(--dropdown-y2)_var(--dropdown-blur2)_var(--dropdown-spread2)_var(--color-shadow-20)]',
  dropdownSurfaceClassName
);

const scrollContainerClassName =
  'flex min-h-0 flex-1 flex-col overflow-y-auto rounded-[calc(var(--radius)-4px)]';

const listClassName =
  'flex shrink-0 flex-col gap-[var(--menu-list-spacing)]';

const itemClassName =
  'group/combobox-item flex min-h-[36px] w-full shrink-0 cursor-pointer items-center rounded-[var(--radius)] text-left outline-none transition-[background-color,color] hover:bg-[var(--color-grey-8)] data-[highlighted]:bg-[var(--color-grey-8)] data-[selected]:bg-[var(--color-grey-16)] data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[disabled]:hover:bg-transparent';

const itemPaddingClassNames = {
  outlined: 'px-[10px]',
  filled: 'px-[8px]',
} as const;

const itemIndicatorClassName =
  'mr-[var(--menu-list-spacing)] flex size-[20px] shrink-0 items-center justify-center opacity-0 transition-opacity data-[selected]:opacity-100 [&_svg]:size-[16px]';

const itemTextClassName =
  'min-w-0 flex-1 truncate text-[length:var(--body2-size-desktop)] leading-[var(--body2-line-height-desktop)] font-[var(--body2-weight)] text-[var(--text-primary)] group-data-[selected]/combobox-item:font-[var(--font-weight-600)]';

const statusClassName =
  'px-[8px] py-[var(--space-1)] text-[length:var(--body2-size-desktop)] leading-[var(--body2-line-height-desktop)] font-[var(--body2-weight)] text-[var(--text-secondary)]';

const emptyStatusClassName = cn(
  statusClassName,
  'empty:h-0 empty:overflow-hidden empty:p-0'
);

const iconSizeClassNames = {
  m: 'size-[20px]',
  s: 'size-[18px]',
} as const;

const getTextColorClassName = ({ disabled }: { disabled: boolean }) =>
  disabled ? 'text-[var(--text-disabled)]' : 'text-foreground';

const getAdornmentColorClassName = ({ disabled }: { disabled: boolean }) =>
  disabled ? 'text-[var(--text-disabled)]' : 'text-[var(--text-secondary)]';

export const Combobox = <TOption extends object>(
  props: ComboboxProps<TOption>
) => {
  const {
    'aria-describedby': ariaDescribedBy,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    autoComplete,
    autoFocus,
    defaultInputValue,
    defaultOpen,
    disabled = false,
    emptyText = 'No options found',
    endAdornment,
    endIcon: EndIcon,
    errorIcon,
    errorText,
    getOptionLabel,
    getOptionValue,
    helperIcon,
    helperText,
    id,
    inputValue,
    invalid = false,
    isOptionDisabled,
    label,
    listErrorText,
    loading = false,
    loadingMore = false,
    loadingText = 'Loading...',
    name,
    onBlur,
    onFocus,
    onInputValueChange,
    onKeyDown,
    onListScroll,
    onOpenChange,
    open,
    options,
    placeholder,
    readOnly,
    ref,
    renderOption,
    required,
    size = 'm',
    startAdornment,
    startIcon: StartIcon,
    variant = 'outlined',
  } = props;
  const multiple = props.multiple ?? false;
  const generatedLabelId = useId();
  const supportTextId = useId();
  const [focused, setFocused] = useState(false);
  const [openState, setOpenState] = useState(defaultOpen ?? false);
  const [hasUserQuery, setHasUserQuery] = useState(false);
  const hasErrorText = Boolean(invalid && errorText);
  const hasHelperText = Boolean(helperText);
  const labelId = label && !ariaLabel ? `${generatedLabelId}-label` : undefined;
  const labelledBy =
    [ariaLabelledBy, labelId].filter(Boolean).join(' ') || undefined;
  const describedBy =
    [ariaDescribedBy, hasErrorText || hasHelperText ? supportTextId : undefined]
      .filter(Boolean)
      .join(' ') || undefined;
  const optionsByValue = useMemo(
    () => new Map(options.map((option) => [getOptionValue(option), option])),
    [options, getOptionValue]
  );
  const uniqueOptions = useMemo(
    () => [...optionsByValue.values()],
    [optionsByValue]
  );
  const resolveOption = (option: TOption) =>
    optionsByValue.get(getOptionValue(option)) ?? option;
  const getSelectedLabel = (option: TOption) =>
    getOptionLabel(resolveOption(option));
  const isItemEqualToValue = (item: TOption, value: TOption) =>
    getOptionValue(item) === getOptionValue(value);
  const isOpen = open ?? openState;
  const isActive = focused || isOpen;

  const handleOpenChange = (
    nextOpen: boolean,
    details: ComboboxChangeEventDetails
  ) => {
    setOpenState(nextOpen);
    if (!nextOpen) {
      setHasUserQuery(false);
    }
    onOpenChange?.(nextOpen, details);
  };

  const handleInputValueChange = (
    nextInputValue: string,
    details: ComboboxChangeEventDetails
  ) => {
    onInputValueChange?.(nextInputValue, details);
    if (details.isCanceled) {
      return;
    }
    if (details.reason === 'input-change') {
      setHasUserQuery(nextInputValue.trim() !== '');
    } else if (details.reason !== 'none') {
      setHasUserQuery(false);
    }
  };

  const input = (inputPlaceholder?: string) => (
    <ComboboxPrimitive.Input
      ref={ref}
      aria-describedby={describedBy}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      autoFocus={autoFocus}
      className={cn(inputClassName, getTextColorClassName({ disabled }))}
      disabled={disabled}
      id={id}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onKeyDown={onKeyDown}
      placeholder={inputPlaceholder}
    />
  );

  const inputGroupContent = multiple ? (
    <ComboboxPrimitive.Chips className={inputContainerClassName}>
      <ComboboxPrimitive.Value>
        {(selectedValue: TOption[]) => (
          <>
            {selectedValue.map((selectedItem) => {
              const selectedOption = resolveOption(selectedItem);
              const selectedLabel = getOptionLabel(selectedOption);
              const selectedContent =
                renderOption?.(selectedOption) ?? selectedLabel;

              if (readOnly) {
                return (
                  <Chip
                    key={getOptionValue(selectedItem)}
                    size="s"
                    variant="soft"
                  >
                    {selectedContent}
                  </Chip>
                );
              }

              return (
                <ComboboxPrimitive.Chip
                  aria-label={selectedLabel}
                  className="contents"
                  key={getOptionValue(selectedItem)}
                >
                  <ComboboxPrimitive.ChipRemove
                    aria-label={`Remove ${selectedLabel}`}
                    render={(removeProps) => (
                      <Chip
                        aria-label={selectedLabel}
                        disabled={disabled}
                        onDelete={removeProps.onClick}
                        size="s"
                        variant="soft"
                      >
                        {selectedContent}
                      </Chip>
                    )}
                  />
                </ComboboxPrimitive.Chip>
              );
            })}
            {input(selectedValue.length > 0 ? '' : placeholder)}
          </>
        )}
      </ComboboxPrimitive.Value>
    </ComboboxPrimitive.Chips>
  ) : (
    <div className={inputContainerClassName}>{input(placeholder)}</div>
  );

  const popupContent = listErrorText ? (
    <div className={cn(statusClassName, 'text-destructive')}>
      {listErrorText}
    </div>
  ) : (
    <div className={scrollContainerClassName} onScroll={onListScroll}>
      {loading ? (
        <output className="sr-only">{loadingText}</output>
      ) : (
        <ComboboxPrimitive.Empty className={emptyStatusClassName}>
          {emptyText}
        </ComboboxPrimitive.Empty>
      )}
      <ComboboxPrimitive.List className={listClassName}>
        {(option: TOption) => (
          <ComboboxPrimitive.Item
            className={cn(itemClassName, itemPaddingClassNames[variant])}
            disabled={isOptionDisabled?.(option)}
            key={getOptionValue(option)}
            value={option}
          >
            {multiple && (
              <ComboboxPrimitive.ItemIndicator
                className={itemIndicatorClassName}
                keepMounted={true}
              >
                <Check aria-hidden="true" />
              </ComboboxPrimitive.ItemIndicator>
            )}
            <span className={itemTextClassName}>
              {renderOption?.(option) ?? getOptionLabel(option)}
            </span>
          </ComboboxPrimitive.Item>
        )}
      </ComboboxPrimitive.List>
      {loading && (
        <ComboboxSkeletonRows
          hasPrecedingOptions={uniqueOptions.length > 0}
          mode="initial"
          rowClassName={cn(itemClassName, itemPaddingClassNames[variant])}
        />
      )}
      {!loading && loadingMore && (
        <output>
          <span className="sr-only">{loadingText}</span>
          <ComboboxSkeletonRows
            hasPrecedingOptions={uniqueOptions.length > 0}
            mode="more"
            rowClassName={cn(itemClassName, itemPaddingClassNames[variant])}
          />
        </output>
      )}
    </div>
  );

  const content = (
    <>
      <ComboboxPrimitive.InputGroup
        className={cn(
          fieldFrameClassNames[variant],
          'cursor-text items-center data-[disabled]:cursor-not-allowed',
          fieldMinHeightClassNames[variant][size],
          getFieldStateClassName({
            active: isActive,
            disabled,
            invalid,
            variant,
          })
        )}
      >
        {Boolean(startAdornment || StartIcon) && (
          <span
            className={cn(
              adornmentClassName,
              startAdornmentClassName,
              getAdornmentColorClassName({ disabled })
            )}
          >
            {startAdornment}
            {StartIcon && (
              <StartIcon className={cn('shrink-0', iconSizeClassNames[size])} />
            )}
          </span>
        )}
        {inputGroupContent}
        {Boolean(endAdornment || EndIcon) && (
          <span
            className={cn(
              adornmentClassName,
              'ml-[8px]',
              getAdornmentColorClassName({ disabled })
            )}
          >
            {endAdornment}
            {EndIcon && (
              <EndIcon className={cn('shrink-0', iconSizeClassNames[size])} />
            )}
          </span>
        )}
        <ComboboxPrimitive.Trigger
          aria-label="Toggle options"
          className={cn(
            triggerClassName,
            getAdornmentColorClassName({ disabled })
          )}
          disabled={disabled}
        >
          <ChevronDown aria-hidden="true" />
        </ComboboxPrimitive.Trigger>
      </ComboboxPrimitive.InputGroup>
      <ComboboxPrimitive.Portal>
        <ComboboxPrimitive.Positioner
          align="start"
          className="z-50 min-w-[var(--anchor-width)]"
          sideOffset={4}
        >
          <ComboboxPrimitive.Popup className={popupClassName}>
            {popupContent}
          </ComboboxPrimitive.Popup>
        </ComboboxPrimitive.Positioner>
      </ComboboxPrimitive.Portal>
    </>
  );

  const root = props.multiple ? (
    <ComboboxPrimitive.Root<TOption, true>
      autoComplete={autoComplete}
      defaultInputValue={defaultInputValue}
      defaultOpen={defaultOpen}
      defaultValue={props.defaultValue}
      disabled={disabled}
      inputValue={inputValue}
      itemToStringLabel={getSelectedLabel}
      itemToStringValue={getOptionValue}
      isItemEqualToValue={isItemEqualToValue}
      items={uniqueOptions}
      multiple={true}
      name={name}
      onInputValueChange={onInputValueChange}
      onOpenChange={handleOpenChange}
      onValueChange={(nextValue, details) =>
        props.onValueChange?.(nextValue.map(resolveOption), details)
      }
      open={open}
      readOnly={readOnly}
      required={required}
      value={props.value}
    >
      {content}
    </ComboboxPrimitive.Root>
  ) : (
    <ComboboxPrimitive.Root<TOption, false>
      autoComplete={autoComplete}
      defaultInputValue={defaultInputValue}
      defaultOpen={defaultOpen}
      defaultValue={props.defaultValue}
      disabled={disabled}
      // A refreshed selected label is display text, not a user search.
      filter={
        hasUserQuery ||
        inputValue !== undefined ||
        defaultInputValue !== undefined
          ? undefined
          : null
      }
      inputValue={inputValue}
      itemToStringLabel={getSelectedLabel}
      itemToStringValue={getOptionValue}
      isItemEqualToValue={isItemEqualToValue}
      items={uniqueOptions}
      name={name}
      onInputValueChange={handleInputValueChange}
      onOpenChange={handleOpenChange}
      onValueChange={(nextValue, details) =>
        props.onValueChange?.(
          nextValue ? resolveOption(nextValue) : null,
          details
        )
      }
      open={open}
      readOnly={readOnly}
      required={required}
      value={props.value}
    >
      {content}
    </ComboboxPrimitive.Root>
  );

  return (
    <Field.Root
      className="flex w-full min-w-0 flex-col"
      data-slot="combobox"
      disabled={disabled}
      invalid={invalid}
    >
      {Boolean(label) && (
        <FieldLabel
          active={isActive}
          disabled={disabled}
          id={labelId}
          invalid={invalid}
          required={required}
        >
          {label}
        </FieldLabel>
      )}
      {root}
      {hasErrorText && (
        <FieldHelperText
          as="field-error"
          icon={errorIcon}
          id={supportTextId}
          invalid
          match={true}
        >
          {errorText}
        </FieldHelperText>
      )}
      {hasHelperText && !hasErrorText && (
        <FieldHelperText
          as="field-description"
          icon={helperIcon}
          id={supportTextId}
        >
          {helperText}
        </FieldHelperText>
      )}
    </Field.Root>
  );
};
