'use client';

import type { InputChangeEventDetails } from '@base-ui/react/input';
import { useNumberInput } from '@ordero/localization/react';
import { useState } from 'react';
import { TextField } from '@/ui/components/TextField';
import type { NumericFieldV2Props } from './types';

export const NumericFieldV2 = (props: NumericFieldV2Props) => {
  const isControlled = 'value' in props;
  const {
    'aria-describedby': ariaDescribedBy,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    allowNegative = false,
    autoComplete,
    autoFocus,
    defaultValue,
    disabled = false,
    endAdornment,
    endIcon,
    errorIcon,
    errorText,
    helperIcon,
    helperText,
    id,
    invalid = false,
    label,
    maxFractionDigits,
    name,
    onBlur,
    onFocus,
    onKeyDown,
    onPaste,
    onValueChange,
    placeholder,
    readOnly,
    ref,
    required,
    size = 'm',
    startAdornment,
    startIcon,
    value,
    variant = 'outlined',
  } = props;
  const numberInput = useNumberInput({ allowNegative, maxFractionDigits });
  const [state, setState] = useState(() => {
    const initialValue = isControlled ? value : defaultValue;
    return {
      value: initialValue,
      text: numberInput.format(initialValue),
      focused: false,
      numberInput,
    };
  });
  const currentValue = isControlled ? value : state.value;

  // Synchronize external values/configuration before rendering children. Keep
  // drafts such as "12," when the parent accepts our latest numeric callback.
  if (
    state.numberInput !== numberInput ||
    !Object.is(currentValue, state.value)
  ) {
    setState({
      ...state,
      numberInput,
      value: currentValue,
      text: numberInput.format(currentValue, state.focused),
    });
  }

  const handleValueChange = (
    text: string,
    details: InputChangeEventDetails
  ) => {
    if (disabled || readOnly) {
      return;
    }
    const result = numberInput.parse(text);
    if (result.status === 'invalid') {
      return;
    }
    const nextValue =
      result.status === 'empty' ? undefined : (result.value ?? state.value);
    setState({ ...state, text: result.text, value: nextValue });
    if (!Object.is(nextValue, state.value)) {
      onValueChange?.(nextValue, details);
    }
  };

  return (
    <TextField
      aria-describedby={ariaDescribedBy}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      autoComplete={autoComplete}
      autoFocus={autoFocus}
      disabled={disabled}
      endAdornment={endAdornment}
      endIcon={endIcon}
      errorIcon={errorIcon}
      errorText={errorText}
      helperIcon={helperIcon}
      helperText={helperText}
      id={id}
      inputMode={maxFractionDigits === 0 ? 'numeric' : 'decimal'}
      invalid={invalid}
      label={label}
      name={name}
      onBlur={(event) => {
        setState((previous) => ({
          ...previous,
          focused: false,
          text: numberInput.format(previous.value),
        }));
        onBlur?.(event);
      }}
      onFocus={(event) => {
        setState((previous) => ({
          ...previous,
          focused: true,
          text: numberInput.format(previous.value, true),
        }));
        onFocus?.(event);
      }}
      onKeyDown={onKeyDown}
      onPaste={(event) => {
        onPaste?.(event);
        if (event.defaultPrevented || disabled || readOnly) {
          return;
        }
        const pasted = event.clipboardData.getData('text/plain');
        const input = event.currentTarget;
        const nextText =
          input.value.slice(0, input.selectionStart ?? 0) +
          pasted +
          input.value.slice(input.selectionEnd ?? input.value.length);
        if (
          numberInput.parse(pasted).status !== 'valid' ||
          numberInput.parse(nextText).status !== 'valid'
        ) {
          event.preventDefault();
        }
      }}
      onValueChange={handleValueChange}
      placeholder={placeholder}
      readOnly={readOnly}
      ref={ref}
      required={required}
      size={size}
      startAdornment={startAdornment}
      startIcon={startIcon}
      type="text"
      value={state.text}
      variant={variant}
    />
  );
};
