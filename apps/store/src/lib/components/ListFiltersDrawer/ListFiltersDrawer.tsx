'use client';

import { Button, Drawer } from '@ordero/ui';
import { ListFilter } from 'lucide-react';
import { useId } from 'react';
import type { ListFiltersDrawerProps } from './types';

const getCloseLabel = (resultsCount?: number) => {
  if (resultsCount === undefined) {
    return 'Show results';
  }

  return resultsCount === 1 ? 'Show 1 result' : `Show ${resultsCount} results`;
};

// Filters apply as they change; the footer keeps reset and close actions
// clear and reachable on both mobile and desktop.
export const ListFiltersDrawer = ({
  activeCount,
  children,
  disabled = false,
  onOpenChange,
  onReset,
  open,
  resultsCount,
  triggerRef,
}: ListFiltersDrawerProps) => {
  const hasActiveFilters = activeCount > 0;
  const showResultsId = useId();

  const handleReset = () => {
    onReset();
    document.getElementById(showResultsId)?.focus();
  };

  return (
    <Drawer.Root onOpenChange={onOpenChange} open={open}>
      <Drawer.Trigger
        aria-label={
          hasActiveFilters ? `Filters, ${activeCount} applied` : undefined
        }
        disabled={disabled}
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
      <Drawer.Popup backdrop="mobile-only">
        <Drawer.Header closeLabel="Close filters">
          <Drawer.Title>Filters</Drawer.Title>
        </Drawer.Header>
        <Drawer.Content>{children}</Drawer.Content>
        <Drawer.Footer>
          <div className="flex w-full items-center gap-[var(--space-1-5)]">
            <Button
              color="inherit"
              disabled={!hasActiveFilters}
              onClick={handleReset}
              size="m"
              type="button"
              variant="text"
            >
              Clear all
            </Button>
            <div className="min-w-0 flex-1">
              <Drawer.Close
                color="primary"
                fullWidth
                id={showResultsId}
                size="m"
                variant="contained"
              >
                {getCloseLabel(resultsCount)}
              </Drawer.Close>
            </div>
          </div>
        </Drawer.Footer>
      </Drawer.Popup>
    </Drawer.Root>
  );
};
