import { PageHeader, Typography } from '@ordero/ui';
import { AppBreadcrumbs } from '@/lib/components/AppBreadcrumbs';
import { productsRootBreadcrumb } from '../../shared/breadcrumbs';
import type { ProductDetailHeaderProps } from './types';

export const ProductDetailHeader = ({ product }: ProductDetailHeaderProps) => (
  <PageHeader.Root>
    <PageHeader.Left>
      <div className="flex min-w-0 flex-col gap-[var(--space-0-5)]">
        <Typography variant="h5">{product.name}</Typography>
        <AppBreadcrumbs
          items={[
            productsRootBreadcrumb,
            { id: 'current-product', label: product.name },
          ]}
        />
      </div>
    </PageHeader.Left>
  </PageHeader.Root>
);
