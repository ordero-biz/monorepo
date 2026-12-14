'use client';

import { useRouter } from 'next/navigation';
import { clientRoutes } from '@/lib/client/routes';
import { useLossQuery } from '@/lib/hooks/losses/useLossQuery';
import { isTerminalQueryError } from '@/lib/utils/isTerminalQueryError';
import { Button, Card, Typography } from '@/ui/index';
import { UpdateLoss } from '../UpdateLoss';
import type { LossDetailProps } from './types';

export const LossDetail = ({ lossId }: LossDetailProps) => {
  const router = useRouter();
  const lossQuery = useLossQuery(lossId);

  if (lossQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <Typography color="text-secondary" variant="body2">
            Loading loss...
          </Typography>
        </Card.Content>
      </Card.Root>
    );
  }

  if (
    lossQuery.isError &&
    (!lossQuery.data || isTerminalQueryError(lossQuery.error))
  ) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Typography variant="body2">
              We couldn&apos;t load this loss right now.
            </Typography>
            <div>
              <Button
                color="inherit"
                onClick={() => lossQuery.refetch()}
                size="s"
                type="button"
              >
                Retry
              </Button>
            </div>
          </div>
        </Card.Content>
      </Card.Root>
    );
  }

  return (
    <UpdateLoss
      key={lossQuery.data.id}
      loss={lossQuery.data}
      onDeleted={() => {
        router.replace(clientRoutes.losses);
      }}
    />
  );
};
