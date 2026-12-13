import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { PageHeader, Typography } from '@/ui/index';
import { lossesRootBreadcrumb } from '../../shared/breadcrumbs';

export const LossesListHeader = () => (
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
  </PageHeader.Root>
);
