'use client';

import {
  type InputChangeEventDetails,
  Input as InputPrimitive,
} from '@base-ui/react/input';
import { useEffect, useState } from 'react';
import {
  fieldFrameClassNames,
  fieldHeightClassNames,
  getFieldStateClassName,
} from '@/ui/lib/fieldStyles';
import { cn } from '@/ui/lib/utils';
import type { InputProps } from './types';

const inputContentRowClassNames = {
  outlined: {
    m: 'flex min-w-0 flex-1 items-center',
    s: 'flex min-w-0 flex-1 items-center',
  },
  filled: {
    m: 'flex min-w-0 flex-1 items-center',
    s: 'flex min-w-0 flex-1 items-center',
  },
} as const;

const inputClassName =
  'min-w-0 flex-1 border-0 bg-transparent p-0 text-[length:var(--input-value-size-desktop)] leading-[var(--input-value-line-height-desktop)] font-[var(--input-value-weight)] outline-none placeholder:text-[var(--text-disabled)] disabled:cursor-not-allowed [&::-webkit-search-cancel-button]:appearance-none';

const adornmentClassName =
  'flex shrink-0 items-center justify-center leading-none text-[length:var(--input-value-size-desktop)] font-[var(--input-value-weight)]';

const startAdornmentClassName = 'mr-[var(--textfield-start-adornment-mr)]';

const endAdornmentClassName = 'ml-[8px] min-w-[24px]';

const iconSizeClassNames = {
  m: 'size-[20px]',
  s: 'size-[18px]',
} as const;

const getAdornmentColorClassName = () => 'text-[var(--text-secondary)]';

const getInputTextColorClassName = ({ disabled }: { disabled: boolean }) =>
  disabled ? 'text-[var(--text-disabled)]' : 'text-foreground';

export const Input = ({
  'aria-describedby': ariaDescribedBy,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  autoCapitalize,
  autoComplete,
  autoCorrect,
  autoFocus,
  defaultValue,
  disabled = false,
  endAdornment,
  endIcon: EndIcon,
  enterKeyHint,
  focused,
  id,
  inputMode,
  invalid = false,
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
  spellCheck,
  startAdornment,
  startIcon: StartIcon,
  type = 'text',
  value,
  variant = 'outlined',
}: InputProps) => {
  const [focusedState, setFocusedState] = useState(false);
  const isFocused = focused ?? focusedState;

  useEffect(() => {
    if (focused !== undefined) {
      setFocusedState(focused);
    }
  }, [focused]);

  return (
    <div
      className={cn(
        fieldFrameClassNames[variant],
        fieldHeightClassNames[variant][size],
        getFieldStateClassName({
          disabled,
          active: isFocused,
          invalid,
          variant,
        })
      )}
      data-slot="input"
    >
      <div className={cn(inputContentRowClassNames[variant][size])}>
        {startAdornment || StartIcon ? (
          <span
            className={cn(
              adornmentClassName,
              startAdornmentClassName,
              getAdornmentColorClassName()
            )}
          >
            {startAdornment}
            {StartIcon ? (
              <StartIcon className={cn('shrink-0', iconSizeClassNames[size])} />
            ) : null}
          </span>
        ) : null}
        <InputPrimitive
          ref={ref}
          aria-describedby={ariaDescribedBy}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={autoCorrect}
          autoFocus={autoFocus}
          className={cn(
            inputClassName,
            getInputTextColorClassName({ disabled })
          )}
          defaultValue={defaultValue}
          disabled={disabled}
          enterKeyHint={enterKeyHint}
          id={id}
          inputMode={inputMode}
          name={name}
          onBlur={(event) => {
            setFocusedState(false);
            onBlur?.(event);
          }}
          onFocus={(event) => {
            setFocusedState(true);
            onFocus?.(event);
          }}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onValueChange={(
            nextValue: string,
            details: InputChangeEventDetails
          ) => {
            onValueChange?.(nextValue, details);
          }}
          placeholder={placeholder}
          readOnly={readOnly}
          required={required}
          spellCheck={spellCheck}
          type={type}
          value={value}
        />
        {endAdornment || EndIcon ? (
          <span
            className={cn(
              adornmentClassName,
              endAdornmentClassName,
              getAdornmentColorClassName()
            )}
          >
            {endAdornment}
            {EndIcon ? (
              <EndIcon className={cn('shrink-0', iconSizeClassNames[size])} />
            ) : null}
          </span>
        ) : null}
      </div>
    </div>
  );
};
