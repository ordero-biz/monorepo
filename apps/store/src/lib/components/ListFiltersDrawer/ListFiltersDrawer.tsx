'use client';

import { Drawer, IconButton } from '@ordero/ui';
import { ListFilter, RotateCcw } from 'lucide-react';
import { useId } from 'react';
import type { ListFiltersDrawerProps } from './types';

// Filters apply as they change; on phones the panel covers the list, so a
// footer button closes it to show the results.
export const ListFiltersDrawer = ({
  activeCount,
  children,
  onOpenChange,
  onReset,
  open,
  triggerRef,
}: ListFiltersDrawerProps) => {
  const hasActiveFilters = activeCount > 0;
  const resetStatusId = useId();

  return (
    <Drawer.Root onOpenChange={onOpenChange} open={open}>
      <Drawer.Trigger
        aria-label={
          hasActiveFilters ? `Filters, ${activeCount} applied` : undefined
        }
        ref={triggerRef}
      >
        <ListFilter aria-hidden="true" />
        Filters
        {hasActiveFilters && (
          <span
            aria-hidden="true"
            className="inline-flex h-[var(--badge-standard-size)] min-w-[var(--badge-standard-size)] items-center justify-center rounded-full bg-[var(--primary-dark)] px-[var(--badge-standard-px)] text-[length:var(--caption-size-desktop)] font-[var(--subtitle2-weight)] text-primary-foreground tabular-nums"
          >
            {activeCount}
          </span>
        )}
      </Drawer.Trigger>
      <Drawer.Popup>
        <Drawer.Header closeLabel="Close filters">
          <Drawer.Title>Filters</Drawer.Title>
          <span className="relative inline-flex">
            <IconButton
              aria-describedby={hasActiveFilters ? resetStatusId : undefined}
              aria-label="Reset filters"
              onClick={onReset}
              type="button"
            >
              <RotateCcw aria-hidden="true" />
            </IconButton>
            {hasActiveFilters && (
              <>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[var(--space-0-5)] right-[var(--space-0-5)] size-[var(--badge-dot-size)] rounded-full bg-[var(--error-main)]"
                />
                <span className="sr-only" id={resetStatusId}>
                  {activeCount} applied
                </span>
              </>
            )}
          </span>
        </Drawer.Header>
        <Drawer.Content>{children}</Drawer.Content>
        <div className="sm:hidden">
          <Drawer.Footer>
            <Drawer.Close
              color="primary"
              fullWidth
              size="l"
              variant="contained"
            >
              Show results
            </Drawer.Close>
          </Drawer.Footer>
        </div>
      </Drawer.Popup>
    </Drawer.Root>
  );
};
