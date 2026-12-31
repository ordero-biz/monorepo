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
      activeCount={categoryFilter.value ? 1 : 0}
      disabled={disabled}
      onReset={() => categoryFilter.onValueChange(null)}
      resultsCount={resultsCount}
      triggerRef={triggerRef}
    >
      <ListFiltersSection title="Category">
        <CategoriesAsyncCombobox
          aria-label="Category"
          endAdornment={
            categoryFilter.value && (
              <IconButton
                aria-label="Clear category"
                color="inherit"
                onClick={(event) => {
                  event.stopPropagation();
                  categoryFilter.onValueChange(null);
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
