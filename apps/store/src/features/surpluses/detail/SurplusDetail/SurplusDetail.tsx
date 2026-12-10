'use client';

import { useRouter } from 'next/navigation';
import { clientRoutes } from '@/lib/client/routes';
import { useSurplusQuery } from '@/lib/hooks/surpluses/useSurplusQuery';
import { isTerminalQueryError } from '@/lib/utils/isTerminalQueryError';
import { Button, Card, Typography } from '@/ui/index';
import { UpdateSurplus } from '../UpdateSurplus';
import type { SurplusDetailProps } from './types';

export const SurplusDetail = ({ surplusId }: SurplusDetailProps) => {
  const router = useRouter();
  const surplusQuery = useSurplusQuery(surplusId);

  if (surplusQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <Typography color="text-secondary" variant="body2">
            Loading surplus...
          </Typography>
        </Card.Content>
      </Card.Root>
    );
  }

  if (
    surplusQuery.isError &&
    (!surplusQuery.data || isTerminalQueryError(surplusQuery.error))
  ) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Typography variant="body2">
              We couldn&apos;t load this surplus right now.
            </Typography>
            <div>
              <Button
                color="inherit"
                onClick={() => surplusQuery.refetch()}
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
    <UpdateSurplus
      key={surplusQuery.data.id}
      onDeleted={() => {
        router.push(clientRoutes.surpluses);
      }}
      surplus={surplusQuery.data}
    />
  );
};
