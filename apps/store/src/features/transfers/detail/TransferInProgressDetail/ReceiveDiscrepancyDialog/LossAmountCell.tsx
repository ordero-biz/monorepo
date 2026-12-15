import { DataTableCell, Skeleton } from '@ordero/ui';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import type { LossValueCellProps } from './types';

export const LossAmountCell = ({
  lossPreview,
  loading,
}: LossValueCellProps) => (
  <DataTableCell width={loading ? 'full' : undefined}>
    {loading ? (
      <Skeleton />
    ) : lossPreview ? (
      <CurrencyValue currency="USD" value={lossPreview.totalLoss} />
    ) : (
      '-'
    )}
  </DataTableCell>
);
