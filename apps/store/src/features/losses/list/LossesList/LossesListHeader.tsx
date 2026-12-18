'use client';

import { useRouter } from 'next/navigation';
import { clientRoutes } from '@/lib/client/routes';
import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { Button, PageHeader, Typography } from '@/ui/index';
import { lossesRootBreadcrumb } from '../../shared/breadcrumbs';

export const LossesListHeader = () => {
  const router = useRouter();

  return (
    <PageHeader.Root>
      <PageHeader.Left>
        <div className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
          <Typography variant="h5">Losses list</Typography>
          <AppBreadcrumbs
            items={[
              {
                id: lossesRootBreadcrumb.id,
                label: lossesRootBreadcrumb.label,
              },
            ]}
          />
        </div>
      </PageHeader.Left>
      <PageHeader.Right>
        <Button
          color="primary"
          onClick={() => router.push(clientRoutes.addLoss)}
          type="button"
        >
          Add loss
        </Button>
      </PageHeader.Right>
    </PageHeader.Root>
  );
};
