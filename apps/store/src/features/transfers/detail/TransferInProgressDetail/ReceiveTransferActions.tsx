'use client';

import { Button, ContextualActionBar } from '@ordero/ui';
import { BaseLayoutContextualActionBar } from '@/features/app-shell';
import type { ReceiveTransferActionsProps } from './types';

export const ReceiveTransferActions = ({
  errorSummary,
  matchAllDisabled,
  pendingIntent,
  onMatchAllSent,
  onReceive,
  onReject,
  receiveLabel,
}: ReceiveTransferActionsProps) => (
  <>
    <div aria-hidden="true" className="h-[var(--space-12)]" />
    <BaseLayoutContextualActionBar>
      <ContextualActionBar.Root ariaLabel="Transfer receive actions">
        <ContextualActionBar.Left>
          {onReject ? (
            <Button
              color="error"
              disabled={pendingIntent !== null}
              onClick={onReject}
              size="m"
              type="button"
              variant="soft"
            >
              Reject
            </Button>
          ) : null}
          {errorSummary}
        </ContextualActionBar.Left>
        <ContextualActionBar.Right>
          <div className="flex items-center gap-[var(--space-1)]">
            <Button
              color="inherit"
              disabled={pendingIntent !== null || matchAllDisabled}
              onClick={onMatchAllSent}
              size="m"
              type="button"
              variant="soft"
            >
              Match all sent
            </Button>
            <Button
              color="primary"
              disabled={pendingIntent !== null}
              onClick={onReceive}
              size="m"
              type="button"
            >
              {pendingIntent === 'receive' ? 'Receiving...' : receiveLabel}
            </Button>
          </div>
        </ContextualActionBar.Right>
      </ContextualActionBar.Root>
    </BaseLayoutContextualActionBar>
  </>
);
