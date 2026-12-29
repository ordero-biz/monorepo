'use client';

import { useSurplusesQuery } from '@/lib/hooks/surpluses/useSurplusesQuery';
import { useTablePagination } from '@/lib/hooks/useTablePagination';
import { Button, Card, DataTable, Typography } from '@/ui/index';
import { columns } from './columns';
import type { SurplusesListProps } from './types';

export const SurplusesList = ({ paginationInput }: SurplusesListProps) => {
  const surplusesQuery = useSurplusesQuery(paginationInput);
  const tablePagination = useTablePagination({
    pageMetadata: surplusesQuery.data?.page,
    paginationInput,
  });

  if (surplusesQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <Typography color="text-secondary" variant="body2">
            Loading surpluses...
          </Typography>
        </Card.Content>
      </Card.Root>
    );
  }

  if (surplusesQuery.isError) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Typography variant="body2">
              We couldn&apos;t load your surpluses right now.
            </Typography>
            <div>
              <Button
                color="inherit"
                onClick={() => surplusesQuery.refetch()}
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
      ariaLabel="Surpluses list"
      columns={columns}
      data={surplusesQuery.data.content}
      emptyMessage="No surpluses found."
      getRowId={(row) => String(row.id)}
      manualPagination
      pagination={tablePagination}
    />
  );
};
