import { Chip } from '@ordero/ui';
import { ListSearchStatus } from '@/lib/components/ListSearchField';
import type { SuppliesListResultsCountProps } from './types';

const getResultsMessage = (resultsCount: number) =>
  `${resultsCount} ${resultsCount === 1 ? 'supply' : 'supplies'} found`;

export const SuppliesListResultsCount = ({
  isFiltered,
  resultsCount,
}: SuppliesListResultsCountProps) => (
  <>
    <Chip size="s" variant="soft">
      <span aria-hidden={resultsCount === undefined} className="tabular-nums">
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
