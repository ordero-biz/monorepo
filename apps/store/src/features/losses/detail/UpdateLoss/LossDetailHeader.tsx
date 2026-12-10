'use client';

import { PageHeader, Typography } from '@ordero/ui';
import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { lossesRootBreadcrumb } from '../../shared/breadcrumbs';
import { LossStatusChip } from '../../shared/LossStatusChip';
import type { LossDetailHeaderProps } from './types';

export const LossDetailHeader = ({ loss }: LossDetailHeaderProps) => {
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
    </PageHeader.Root>
  );
};
