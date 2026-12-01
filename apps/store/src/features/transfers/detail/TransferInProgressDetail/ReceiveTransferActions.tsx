'use client';

import { Button, ContextualActionBar } from '@ordero/ui';
import { BaseLayoutContextualActionBar } from '@/features/app-shell';

export const ReceiveTransferActions = () => (
  <>
    <div aria-hidden="true" className="h-[var(--space-12)]" />
    <BaseLayoutContextualActionBar>
      <ContextualActionBar.Root ariaLabel="Transfer receive actions">
        <ContextualActionBar.Left>{null}</ContextualActionBar.Left>
        <ContextualActionBar.Right>
          <Button color="primary" size="m" type="button">
            Receive
          </Button>
        </ContextualActionBar.Right>
      </ContextualActionBar.Root>
    </BaseLayoutContextualActionBar>
  </>
);
