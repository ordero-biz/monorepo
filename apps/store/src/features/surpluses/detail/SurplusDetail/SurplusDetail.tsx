'use client';

import { useState } from 'react';
import { clientRoutes, getSurplusDetailRoute } from '@/lib/client/routes';
import { useSurplusQuery } from '@/lib/hooks/surpluses/useSurplusQuery';
import { useReplaceFromPath } from '@/lib/hooks/useReplaceFromPath';
import { isTerminalQueryError } from '@/lib/utils/isTerminalQueryError';
import { Button, Card, Typography } from '@/ui/index';
import { UpdateSurplus } from '../UpdateSurplus';
import type { SurplusDetailProps } from './types';

export const SurplusDetail = ({ surplusId }: SurplusDetailProps) => {
  const [isDeleted, setIsDeleted] = useState(false);
  const replaceDeletedDetail = useReplaceFromPath(
    getSurplusDetailRoute(surplusId),
    clientRoutes.surpluses
  );
  const surplusQuery = useSurplusQuery(surplusId, { enabled: !isDeleted });

  if (isDeleted) {
    return null;
  }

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
        setIsDeleted(true);
        replaceDeletedDetail();
      }}
      surplus={surplusQuery.data}
    />
  );
};
