'use client';

import { IconButton, TextField } from '@ordero/ui';
import { Search, X } from 'lucide-react';
import { type KeyboardEvent, useRef } from 'react';
import type { ListSearchFieldProps } from './types';

export const ListSearchField = ({
  'aria-label': ariaLabel,
  disabled = false,
  onClear,
  onSubmit,
  onValueChange,
  placeholder,
  submitOnBlur = true,
  value,
}: ListSearchFieldProps) => {
  const inputRef = useRef<HTMLElement>(null);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      onSubmit();
      return;
    }

    if (event.key === 'Escape' && value) {
      event.preventDefault();
      event.stopPropagation();
      onClear();
    }
  };

  return (
    <search className="w-full">
      <TextField
        aria-label={ariaLabel}
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect="off"
        disabled={disabled}
        endAdornment={
          value && (
            <IconButton
              aria-label="Clear search"
              color="inherit"
              disabled={disabled}
              onClick={() => {
                onClear();
                inputRef.current?.focus();
              }}
              size="xs"
              type="button"
              variant="text"
            >
              <X aria-hidden="true" />
            </IconButton>
          )
        }
        enterKeyHint="search"
        onBlur={submitOnBlur ? onSubmit : undefined}
        onKeyDown={handleKeyDown}
        onValueChange={onValueChange}
        placeholder={placeholder}
        ref={inputRef}
        size="s"
        spellCheck={false}
        startIcon={Search}
        type="search"
        value={value}
      />
    </search>
  );
};
