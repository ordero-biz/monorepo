import { Chip } from '@ordero/ui';
import { ListSearchStatus } from '@/lib/components/ListSearchField';
import type { ProductsListResultsCountProps } from './types';

const getProductCountLabel = (count: number) =>
  `${count} ${count === 1 ? 'product' : 'products'}`;

const getResultsMessage = (resultsCount: number) =>
  `${getProductCountLabel(resultsCount)} found`;

export const ProductsListResultsCount = ({
  isFiltered,
  isLoading,
  resultsCount,
}: ProductsListResultsCountProps) => (
  <>
    <Chip size="s" variant="soft">
      <span
        className={
          isLoading
            ? 'tabular-nums opacity-50 transition-opacity duration-150'
            : 'tabular-nums transition-opacity duration-150'
        }
      >
        {resultsCount}
      </span>
    </Chip>
    <ListSearchStatus
      message={
        isFiltered && !isLoading ? getResultsMessage(resultsCount) : undefined
      }
    />
  </>
);
