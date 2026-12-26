'use client';

import { useRef } from 'react';
import { ListSearchField } from '@/lib/components/ListSearchField';
import { useSuppliesQuery } from '@/lib/hooks/supplies/useSuppliesQuery';
import {
  getTablePagination,
  useTablePageCorrection,
} from '@/lib/hooks/useTablePagination';
import { Button, Card, DataTable, Typography } from '@/ui/index';
import { columns } from './columns';
import { SuppliesListResultsCount } from './SuppliesListResultsCount';
import type { SuppliesListProps } from './types';

const emptyMessages = {
  default: 'No supplies found.',
  search: 'No supplies match your search.',
} as const;

export const SuppliesList = ({
  filter,
  pagination,
  paginationInput,
  search,
}: SuppliesListProps) => {
  const suppliesQuery = useSuppliesQuery(paginationInput, filter);
  const pageMetadata = suppliesQuery.data?.page;
  const settledIsFilteredRef = useRef(Boolean(filter));

  if (!suppliesQuery.isPlaceholderData) {
    settledIsFilteredRef.current = Boolean(filter);
  }

  useTablePageCorrection({
    pageMetadata: suppliesQuery.isPlaceholderData ? undefined : pageMetadata,
    pagination,
  });

  const title = (
    <h2 className="text-[length:var(--subtitle1-size-desktop)] leading-[var(--subtitle1-line-height-desktop)] font-[var(--subtitle1-weight)] [font-family:var(--subtitle1-family)]">
      Supplies
    </h2>
  );

  const searchField = (
    <ListSearchField
      aria-label="Search supplies"
      disabled={suppliesQuery.isPending}
      onClear={search.onClear}
      onSubmit={search.onSubmit}
      onValueChange={search.onValueChange}
      placeholder="Search by supply or invoice number"
      value={search.value}
    />
  );

  if (suppliesQuery.isPending) {
    return (
      <Card.Root variant="filled">
        <Card.Content>
          <div className="flex w-full flex-col gap-[var(--space-2)]">
            {title}
            {searchField}
          </div>
        </Card.Content>
        <Card.Content>
          <Typography color="text-secondary" variant="body2">
            Loading supplies...
          </Typography>
        </Card.Content>
      </Card.Root>
    );
  }

  if (suppliesQuery.isError) {
    return (
      <Card.Root variant="filled">
        <Card.Content>{title}</Card.Content>
        <Card.Content>
          <div className="flex flex-col gap-[var(--space-2)]">
            <Typography variant="body2">
              We couldn&apos;t load your supplies right now.
            </Typography>
            <div>
              <Button
                color="inherit"
                onClick={() => suppliesQuery.refetch()}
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
      ariaLabel="Supplies list"
      columns={columns}
      data={suppliesQuery.data.content}
      emptyMessage={
        settledIsFilteredRef.current
          ? emptyMessages.search
          : emptyMessages.default
      }
      getRowId={(row) => String(row.id)}
      header={
        <div className="flex w-full flex-col gap-[var(--space-2)]">
          <div className="flex items-center gap-[var(--space-1)]">
            {title}
            <SuppliesListResultsCount
              isFiltered={Boolean(filter)}
              resultsCount={
                suppliesQuery.isPlaceholderData
                  ? undefined
                  : suppliesQuery.data.page.totalElements
              }
            />
          </div>
          {searchField}
        </div>
      }
      manualPagination
      pagination={getTablePagination({ pageMetadata, pagination })}
    />
  );
};
