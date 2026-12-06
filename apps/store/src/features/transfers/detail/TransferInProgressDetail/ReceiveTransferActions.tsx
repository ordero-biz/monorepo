'use client';

import { Button, ContextualActionBar } from '@ordero/ui';
import { BaseLayoutContextualActionBar } from '@/features/app-shell';
import type { ReceiveTransferActionsProps } from './types';

export const ReceiveTransferActions = ({
  pendingIntent,
  onReceive,
}: ReceiveTransferActionsProps) => (
  <>
    <div aria-hidden="true" className="h-[var(--space-12)]" />
    <BaseLayoutContextualActionBar>
      <ContextualActionBar.Root ariaLabel="Transfer receive actions">
        <ContextualActionBar.Left>{null}</ContextualActionBar.Left>
        <ContextualActionBar.Right>
          <Button
            color="primary"
            disabled={pendingIntent !== null}
            onClick={onReceive}
            size="m"
            type="button"
          >
            {pendingIntent === 'receive' ? 'Receiving...' : 'Receive'}
          </Button>
        </ContextualActionBar.Right>
      </ContextualActionBar.Root>
    </BaseLayoutContextualActionBar>
  </>
);
