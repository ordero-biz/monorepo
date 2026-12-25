'use client';

import { Button, Chip } from '@ordero/ui';
import { Trash2 } from 'lucide-react';
import { useRef } from 'react';
import type { ListAppliedFiltersProps } from './types';

// Shows what the filters panel narrows the list to, so it stays visible after
// the panel closes. Renders nothing when no filter is set.
export const ListAppliedFilters = ({
  filters,
  focusTargetRef,
  onClear,
}: ListAppliedFiltersProps) => {
  const clearButtonRef = useRef<HTMLElement>(null);
  const appliedFilters = filters.filter(({ values }) => values.length > 0);
  const valuesCount = appliedFilters.reduce(
    (count, { values }) => count + values.length,
    0
  );

  // A removed button leaves focus on the page body, so move it to a control
  // that stays: Clear while other values remain, otherwise the focus target.
  const handleRemove = (onRemove: () => void) => {
    onRemove();
    (valuesCount > 1 ? clearButtonRef : focusTargetRef).current?.focus();
  };

  const handleClear = () => {
    onClear();
    focusTargetRef.current?.focus();
  };

  if (appliedFilters.length === 0) {
    return null;
  }

  return (
    <ul
      aria-label="Applied filters"
      className="flex flex-wrap items-center gap-[var(--space-1)]"
    >
      {appliedFilters.map((filter) => (
        <li
          className="flex flex-wrap items-center gap-[var(--space-1)] rounded-[var(--radius-1)] border border-dashed border-border p-[var(--space-1)]"
          key={filter.id}
        >
          <span className="text-[length:var(--subtitle2-size-desktop)] leading-[var(--subtitle2-line-height-desktop)] font-[var(--subtitle2-weight)]">
            {filter.label}:
          </span>
          {filter.values.map((value) => (
            <Chip
              aria-label={`${filter.label} ${value.label}`}
              key={value.id}
              onDelete={() => handleRemove(value.onRemove)}
              size="s"
              variant="soft"
            >
              {value.label}
            </Chip>
          ))}
        </li>
      ))}
      <li>
        <Button
          color="error"
          onClick={handleClear}
          ref={clearButtonRef}
          size="s"
          startIcon={<Trash2 aria-hidden="true" />}
          type="button"
          variant="text"
        >
          Clear
        </Button>
      </li>
    </ul>
  );
};
