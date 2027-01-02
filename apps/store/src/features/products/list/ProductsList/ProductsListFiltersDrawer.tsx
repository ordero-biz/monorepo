'use client';

import { X } from 'lucide-react';
import { useRef } from 'react';
import { CategoriesAsyncCombobox } from '@/features/categories';
import {
  ListFiltersDrawer,
  ListFiltersSection,
} from '@/lib/components/ListFiltersDrawer';
import { IconButton } from '@/ui/index';
import type { ProductsListFiltersDrawerProps } from './types';

export const ProductsListFiltersDrawer = ({
  categoryFilter,
  disabled,
  resultsCount,
  triggerRef,
}: ProductsListFiltersDrawerProps) => {
  const categoryInputRef = useRef<HTMLInputElement>(null);

  return (
    <ListFiltersDrawer
      activeCount={categoryFilter.value.length}
      disabled={disabled}
      onReset={() => categoryFilter.onValueChange([])}
      resultsCount={resultsCount}
      triggerRef={triggerRef}
    >
      <ListFiltersSection title="Category">
        <CategoriesAsyncCombobox
          aria-label="Category"
          endAdornment={
            categoryFilter.value.length > 0 && (
              <IconButton
                aria-label="Clear categories"
                color="inherit"
                onClick={(event) => {
                  event.stopPropagation();
                  categoryFilter.onValueChange([]);
                  categoryInputRef.current?.focus();
                }}
                onPointerDown={(event) => event.stopPropagation()}
                size="xs"
                type="button"
                variant="text"
              >
                <X aria-hidden="true" />
              </IconButton>
            )
          }
          helperText="Subcategories are included"
          multiple
          onValueChange={categoryFilter.onValueChange}
          placeholder="All categories"
          ref={categoryInputRef}
          size="s"
          value={categoryFilter.value}
        />
      </ListFiltersSection>
    </ListFiltersDrawer>
  );
};
