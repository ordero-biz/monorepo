'use client';

import { useRouter } from 'next/navigation';
import { clientRoutes } from '@/lib/client/routes';
import { Button, PageHeader, Typography } from '@/ui/index';

export const SuppliesListHeader = () => {
  const router = useRouter();

  return (
    <PageHeader.Root>
      <PageHeader.Left>
        <Typography variant="h5">Supplies</Typography>
      </PageHeader.Left>
      <PageHeader.Right>
        <Button
          color="primary"
          onClick={() => router.push(clientRoutes.addSupply)}
          type="button"
        >
          Add supply
        </Button>
      </PageHeader.Right>
    </PageHeader.Root>
  );
};
