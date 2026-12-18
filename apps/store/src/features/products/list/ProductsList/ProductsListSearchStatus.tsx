import { ListSearchStatus } from '@/lib/components/ListSearchField';
import type { ProductsListSearchStatusProps } from './types';

const getResultsMessage = (resultsCount: number) =>
  `${resultsCount} ${resultsCount === 1 ? 'product' : 'products'} found`;

export const ProductsListSearchStatus = ({
  isFiltered,
  resultsCount,
}: ProductsListSearchStatusProps) => (
  <ListSearchStatus
    message={
      isFiltered && resultsCount !== undefined
        ? getResultsMessage(resultsCount)
        : undefined
    }
  />
);
