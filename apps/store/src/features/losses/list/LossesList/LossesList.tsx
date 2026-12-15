'use client';

import { useLossesQuery } from '@/lib/hooks/losses/useLossesQuery';
import { useTablePagination } from '@/lib/hooks/useTablePagination';
import { Button, Card, DataTable, Typography } from '@/ui/index';
import { columns } from './columns';
import type { LossesListProps } from './types';

export const LossesList = ({ paginationInput }: LossesListProps) => {
  const lossesQuery = useLossesQuery(paginationInput);
  const tablePagination = useTablePagination({
    pageMetadata: lossesQuery.data?.page,
    paginationInput,
  });

  if (lossesQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <Typography color="text-secondary" variant="body2">
            Loading losses...
          </Typography>
        </Card.Content>
      </Card.Root>
    );
  }

  if (lossesQuery.isError) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Typography variant="body2">
              We couldn&apos;t load your losses right now.
            </Typography>
            <div>
              <Button
                color="inherit"
                onClick={() => lossesQuery.refetch()}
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
    <DataTable
      ariaLabel="Losses list"
      columns={columns}
      data={lossesQuery.data.content}
      emptyMessage="No losses found."
      getRowId={(row) => String(row.id)}
      manualPagination
      pagination={tablePagination}
    />
  );
};
