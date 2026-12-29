'use client';

import { useRouter } from 'next/navigation';
import { clientRoutes } from '@/lib/client/routes';
import { Button, PageHeader, Typography } from '@/ui/index';

export const SurplusesListHeader = () => {
  const router = useRouter();

  return (
    <PageHeader.Root>
      <PageHeader.Left>
        <Typography variant="h5">Surpluses</Typography>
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
