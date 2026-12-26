'use client';

import { IconButton, TextField } from '@ordero/ui';
import { Search, X } from 'lucide-react';
import { type KeyboardEvent, useEffect, useRef, useState } from 'react';
import type { ListSearchFieldProps } from './types';

const LOADING_INDICATOR_DELAY_MS = 250;

const SearchLoadingIcon = ({ className }: { className?: string }) => (
  <Search
    aria-hidden="true"
    className={[className, 'animate-pulse motion-reduce:animate-none']
      .filter(Boolean)
      .join(' ')}
  />
);

export const ListSearchField = ({
  'aria-label': ariaLabel,
  disabled = false,
  isLoading = false,
  onClear,
  onSubmit,
  onValueChange,
  placeholder,
  submitOnBlur = true,
  value,
}: ListSearchFieldProps) => {
  const inputRef = useRef<HTMLElement>(null);
  const [showLoadingIndicator, setShowLoadingIndicator] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setShowLoadingIndicator(false);
      return;
    }

    const timeoutId = setTimeout(
      () => setShowLoadingIndicator(true),
      LOADING_INDICATOR_DELAY_MS
    );

    return () => clearTimeout(timeoutId);
  }, [isLoading]);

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
        startIcon={showLoadingIndicator ? SearchLoadingIcon : Search}
        type="search"
        value={value}
      />
    </search>
  );
};
