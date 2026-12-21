import { Chip } from '@ordero/ui';
import { ListSearchStatus } from '@/lib/components/ListSearchField';
import type { ProductsListResultsCountProps } from './types';

const getProductCountLabel = (count: number) =>
  `${count} ${count === 1 ? 'product' : 'products'}`;

const getResultsMessage = (resultsCount: number) =>
  `${getProductCountLabel(resultsCount)} found`;

export const ProductsListResultsCount = ({
  isFiltered,
  resultsCount,
}: ProductsListResultsCountProps) => (
  <>
    <Chip size="s" variant="soft">
      <span
        aria-hidden={resultsCount === undefined}
        className="tabular-nums"
      >
        {resultsCount === undefined ? '...' : resultsCount}
      </span>
    </Chip>
    <ListSearchStatus
      message={
        isFiltered && resultsCount !== undefined
          ? getResultsMessage(resultsCount)
          : undefined
      }
    />
  </>
);
