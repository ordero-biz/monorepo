'use client';

import { useRouter } from 'next/navigation';
import { clientRoutes } from '@/lib/client/routes';
import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { Button, PageHeader, Typography } from '@/ui/index';
import { surplusesRootBreadcrumb } from '../../shared/breadcrumbs';

export const SurplusesListHeader = () => {
  const router = useRouter();

  return (
    <PageHeader.Root>
      <PageHeader.Left>
        <div className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
          <Typography variant="h5">Surpluses list</Typography>
          <AppBreadcrumbs
            items={[
              {
                id: surplusesRootBreadcrumb.id,
                label: surplusesRootBreadcrumb.label,
              },
            ]}
          />
        </div>
      </PageHeader.Left>
      <PageHeader.Right>
        <Button
          color="primary"
          onClick={() => router.push(clientRoutes.addSurplus)}
          type="button"
        >
          Add surplus
        </Button>
      </PageHeader.Right>
    </PageHeader.Root>
  );
};
