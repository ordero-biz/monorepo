import { Chip } from '@ordero/ui';
import { ListSearchStatus } from '@/lib/components/ListSearchField';
import type { SuppliesListResultsCountProps } from './types';

const getResultsMessage = (resultsCount: number) =>
  `${resultsCount} ${resultsCount === 1 ? 'supply' : 'supplies'} found`;

export const SuppliesListResultsCount = ({
  isFiltered,
  isLoading,
  resultsCount,
}: SuppliesListResultsCountProps) => (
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
