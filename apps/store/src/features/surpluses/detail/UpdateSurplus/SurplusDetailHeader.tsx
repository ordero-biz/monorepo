'use client';

import { Menu, PageHeader, Typography } from '@ordero/ui';
import { EllipsisVertical, Trash2 } from 'lucide-react';
import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { FormConflictResolver } from '@/lib/components/FormConflictResolver';
import { SURPLUS_STATUS } from '@/lib/domain/surpluses/constants';
import { surplusesRootBreadcrumb } from '../../shared/breadcrumbs';
import { SurplusStatusChip } from '../../shared/SurplusStatusChip';
import { DeleteSurplusDialog } from '../DeleteSurplus';
import type { SurplusDetailHeaderProps } from './types';

export const SurplusDetailHeader = ({
  isDeleteDialogOpen,
  isSubmitting,
  onDeleteDialogOpenChange,
  onDeleted,
  surplus,
}: SurplusDetailHeaderProps) => {
  const resolver = FormConflictResolver.useContext();
  const isDraft = surplus.status === SURPLUS_STATUS.DRAFT;
  const deleteDisabled = isSubmitting || (resolver?.isReadOnly ?? false);
  const surplusTitle = surplus.surplusNumber || 'Surplus';

  return (
    <PageHeader.Root>
      <PageHeader.Left>
        <div className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
          <div className="flex min-w-0 items-center gap-[var(--space-1)]">
            <Typography variant="h5">{surplusTitle}</Typography>
            <SurplusStatusChip status={surplus.status} />
          </div>
          <AppBreadcrumbs
            items={[
              surplusesRootBreadcrumb,
              { id: 'current-surplus', label: surplusTitle },
            ]}
          />
        </div>
      </PageHeader.Left>

      {isDraft ? (
        <PageHeader.Right>
          <Menu.Root>
            <Menu.Trigger
              aria-label={`Actions for ${surplusTitle}`}
              appearance="iconButton"
              disabled={deleteDisabled}
              size="s"
              title={`Actions for ${surplusTitle}`}
            >
              <EllipsisVertical aria-hidden="true" />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner align="end">
                <Menu.Popup>
                  <Menu.Item
                    color="error"
                    disabled={deleteDisabled}
                    onClick={() => onDeleteDialogOpenChange(true)}
                  >
                    <Trash2
                      aria-hidden="true"
                      className="size-[var(--icon-button-xs-icon)]"
                    />
                    Delete surplus
                  </Menu.Item>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>

          <DeleteSurplusDialog
            disabled={deleteDisabled}
            onDeleted={onDeleted}
            onOpenChange={onDeleteDialogOpenChange}
            open={isDeleteDialogOpen}
            surplus={surplus}
          />
        </PageHeader.Right>
      ) : null}
    </PageHeader.Root>
  );
};
