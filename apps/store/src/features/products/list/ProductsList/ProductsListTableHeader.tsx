import { ListSearchStatus } from '@/lib/components/ListSearchField';
import type { ProductsListTableHeaderProps } from './types';

const getResultsMessage = (resultsCount: number) =>
  `${resultsCount} ${resultsCount === 1 ? 'product' : 'products'} found`;

export const ProductsListTableHeader = ({
  header,
  isFiltered,
  resultsCount,
}: ProductsListTableHeaderProps) => (
  <div className="flex w-full flex-col">
    {header}
    <ListSearchStatus
      message={isFiltered ? getResultsMessage(resultsCount) : undefined}
    />
  </div>
);
