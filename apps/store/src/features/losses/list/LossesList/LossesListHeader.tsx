'use client';

import { useRouter } from 'next/navigation';
import { clientRoutes } from '@/lib/client/routes';
import { Button, PageHeader, Typography } from '@/ui/index';

export const LossesListHeader = () => {
  const router = useRouter();

  return (
    <PageHeader.Root>
      <PageHeader.Left>
        <Typography variant="h5">Losses</Typography>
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
