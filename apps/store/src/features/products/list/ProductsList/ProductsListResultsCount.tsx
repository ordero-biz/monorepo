import { Typography } from '@/ui/index';
import type { ProductsListResultsCountProps } from './types';

const getProductCountLabel = (count: number) =>
  `${count} ${count === 1 ? 'product' : 'products'}`;

const getResultsMessage = (resultsCount: number) =>
  `${getProductCountLabel(resultsCount)} found`;

export const ProductsListResultsCount = ({
  isFiltered,
  resultsCount,
}: ProductsListResultsCountProps) => {
  let settledMessage: string | undefined;

  if (resultsCount !== undefined) {
    settledMessage = isFiltered
      ? getResultsMessage(resultsCount)
      : getProductCountLabel(resultsCount);
  }

  return (
    <Typography color="text-secondary" variant="body2">
      <output aria-live="polite" className="tabular-nums">
        {settledMessage}
      </output>
      {resultsCount === undefined && (
        <span aria-hidden="true">Updating results...</span>
      )}
    </Typography>
  );
};
