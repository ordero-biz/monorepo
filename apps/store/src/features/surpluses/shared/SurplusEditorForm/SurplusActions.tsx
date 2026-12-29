'use client';

import { Button, ContextualActionBar, Dialog, Typography } from '@ordero/ui';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { BaseLayoutContextualActionBar } from '@/features/app-shell';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import type { SurplusActionsProps } from './types';

export const SurplusActions = ({
  count,
  errorSummary,
  deleteDisabled = false,
  selectedCount,
  onClearSelection,
  onDeleteSelected,
  total,
  pendingIntent,
  onComplete,
}: SurplusActionsProps) => {
  const resolver = FormConflictResolver.useContext();
  const submitDisabled = resolver?.isReadOnly ?? false;
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);
  const isSubmitting = pendingIntent !== null;

  return (
    <>
      <div aria-hidden="true" className="h-[var(--space-12)]" />
      <BaseLayoutContextualActionBar>
        <ContextualActionBar.Root
          ariaLabel={
            selectedCount > 0
              ? 'Surplus entry bulk actions'
              : 'Surplus creation actions'
          }
        >
          <ContextualActionBar.Left>
            {selectedCount > 0 ? (
              <>
                <Typography variant="body2">
                  {selectedCount} selected
                </Typography>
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
                {count} {count === 1 ? 'product' : 'products'} · Total{' '}
                <CurrencyValue currency="USD" value={total} />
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
              <div className="flex items-center gap-[var(--space-1)]">
                <FormConflictResolver.ReviewButton />
                <Button
                  color="inherit"
                  disabled={isSubmitting || submitDisabled}
                  size="m"
                  type="submit"
                  variant="outlined"
                >
                  {pendingIntent === 'draft' ? 'Saving...' : 'Save draft'}
                </Button>
                <Button
                  color="primary"
                  disabled={isSubmitting || submitDisabled}
                  onClick={() => setCompleteDialogOpen(true)}
                  size="m"
                  type="button"
                >
                  {pendingIntent === 'complete'
                    ? 'Finalizing...'
                    : 'Finalize surplus'}
                </Button>
              </div>
            )}
          </ContextualActionBar.Right>
        </ContextualActionBar.Root>
      </BaseLayoutContextualActionBar>
      <Dialog.Root
        onOpenChange={setCompleteDialogOpen}
        open={completeDialogOpen}
      >
        <Dialog.Portal>
          <Dialog.Backdrop />
          <Dialog.Viewport>
            <Dialog.Popup size="xs">
              <Dialog.Header>
                <Dialog.Title>Finalize surplus</Dialog.Title>
              </Dialog.Header>
              <Dialog.Content>
                <div className="flex flex-col gap-[var(--space-2)]">
                  <Typography variant="body1">
                    Are you sure you want to finalize this surplus?
                  </Typography>
                  <Typography variant="body1">
                    <strong>
                      This action cannot be undone. The products will be added
                      to the warehouse stock and the surplus will no longer be
                      editable.
                    </strong>
                  </Typography>
                </div>
              </Dialog.Content>
              <Dialog.Footer closeButtonLabel="Cancel">
                <Button
                  color="primary"
                  disabled={isSubmitting || submitDisabled}
                  onClick={() => {
                    setCompleteDialogOpen(false);
                    onComplete();
                  }}
                  type="button"
                >
                  Finalize surplus
                </Button>
              </Dialog.Footer>
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
};
