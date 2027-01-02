'use client';

import { useRouter } from 'next/navigation';
import { clientRoutes } from '@/lib/client/routes';
import { Button, PageHeader, Typography } from '@/ui/index';

export const InventoryCountsListHeader = () => {
  const router = useRouter();

  return (
    <PageHeader.Root>
      <PageHeader.Left>
        <Typography variant="h5">Inventory counts</Typography>
      </PageHeader.Left>
      <PageHeader.Right>
        <Button
          color="primary"
          onClick={() => router.push(clientRoutes.addInventoryCount)}
          type="button"
        >
          Add inventory count
        </Button>
      </PageHeader.Right>
    </PageHeader.Root>
  );
};
