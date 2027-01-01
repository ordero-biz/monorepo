import { Chip } from '@ordero/ui';
import { ListSearchStatus } from '@/lib/components/ListSearchField';
import type { InventoryCountsListResultsCountProps } from './types';

const getResultsMessage = (resultsCount: number) =>
  `${resultsCount} ${resultsCount === 1 ? 'inventory count' : 'inventory counts'} found`;

export const InventoryCountsListResultsCount = ({
  isFiltered,
  isLoading,
  resultsCount,
}: InventoryCountsListResultsCountProps) => (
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
