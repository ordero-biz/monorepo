'use client';

import { Menu, PageHeader, Typography } from '@ordero/ui';
import { EllipsisVertical, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import { lossesRootBreadcrumb } from '../../shared/breadcrumbs';
import { LossStatusChip } from '../../shared/LossStatusChip';
import { DeleteLossDialog } from '../DeleteLoss';
import type { LossDetailHeaderProps } from './types';

export const LossDetailHeader = ({
  loss,
  onDeleted,
}: LossDetailHeaderProps) => {
  const resolver = FormConflictResolver.useContext();
  const deleteDisabled = resolver?.isReadOnly ?? false;
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const lossTitle = loss.lossNumber || 'Loss';

  return (
    <PageHeader.Root>
      <PageHeader.Left>
        <div className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
          <div className="flex min-w-0 items-center gap-[var(--space-1)]">
            <Typography variant="h5">{lossTitle}</Typography>
            <LossStatusChip status={loss.status} />
          </div>
          <AppBreadcrumbs
            items={[
              lossesRootBreadcrumb,
              { id: 'current-loss', label: lossTitle },
            ]}
          />
        </div>
      </PageHeader.Left>

      <PageHeader.Right>
        <Menu.Root>
          <Menu.Trigger
            aria-label={`Actions for ${lossTitle}`}
            appearance="iconButton"
            disabled={deleteDisabled}
            size="s"
            title={`Actions for ${lossTitle}`}
          >
            <EllipsisVertical aria-hidden="true" />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner align="end">
              <Menu.Popup>
                <Menu.Item
                  color="error"
                  disabled={deleteDisabled}
                  onClick={() => setIsDeleteDialogOpen(true)}
                >
                  <Trash2
                    aria-hidden="true"
                    className="size-[var(--icon-button-xs-icon)]"
                  />
                  Delete loss
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>

        <DeleteLossDialog
          disabled={deleteDisabled}
          onDeleted={onDeleted}
          onOpenChange={setIsDeleteDialogOpen}
          open={isDeleteDialogOpen}
          loss={loss}
        />
      </PageHeader.Right>
    </PageHeader.Root>
  );
};
