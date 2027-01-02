'use client';

import { Button, ContextualActionBar, Typography } from '@ordero/ui';
import { Trash2 } from 'lucide-react';
import { BaseLayoutContextualActionBar } from '@/features/app-shell';
import type { InventoryCountActionsProps } from './types';

export const InventoryCountActions = ({
  count,
  errorSummary,
  deleteDisabled = false,
  isSubmitting,
  selectedCount,
  onClearSelection,
  onDeleteSelected,
}: InventoryCountActionsProps) => (
  <>
    <div aria-hidden="true" className="h-[var(--space-12)]" />
    <BaseLayoutContextualActionBar>
      <ContextualActionBar.Root
        ariaLabel={
          selectedCount > 0
            ? 'Inventory count entry bulk actions'
            : 'Inventory count actions'
        }
      >
        <ContextualActionBar.Left>
          {selectedCount > 0 ? (
            <>
              <Typography variant="body2">{selectedCount} selected</Typography>
              <Button
                color="inherit"
                onClick={onClearSelection}
                size="s"
                type="button"
                variant="text"
              >
                Clear selection
              </Button>
            </>
          ) : (
            <Typography variant="body2">
              {count} {count === 1 ? 'product' : 'products'}
            </Typography>
          )}
          {errorSummary}
        </ContextualActionBar.Left>
        <ContextualActionBar.Right>
          {selectedCount > 0 ? (
            <Button
              color="error"
              disabled={deleteDisabled}
              onClick={onDeleteSelected}
              size="m"
              startIcon={<Trash2 aria-hidden="true" />}
              type="button"
              variant="soft"
            >
              Delete
            </Button>
          ) : (
            <Button
              color="primary"
              disabled={isSubmitting}
              size="m"
              type="submit"
            >
              {isSubmitting ? 'Saving...' : 'Save draft'}
            </Button>
          )}
        </ContextualActionBar.Right>
      </ContextualActionBar.Root>
    </BaseLayoutContextualActionBar>
  </>
);
