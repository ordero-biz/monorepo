import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { PageHeader, Typography } from '@/ui/index';
import { surplusesRootBreadcrumb } from '../../shared/breadcrumbs';

export const SurplusesListHeader = () => (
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
  </PageHeader.Root>
);
