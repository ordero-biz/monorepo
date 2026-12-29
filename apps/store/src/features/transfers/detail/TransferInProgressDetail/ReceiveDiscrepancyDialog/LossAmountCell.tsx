import { DataTableCell, Skeleton } from '@ordero/ui';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import type { LossValueCellProps } from './types';

export const LossAmountCell = ({
  lossPreview,
  loading,
}: LossValueCellProps) => {
  if (loading) {
    return (
      <DataTableCell width="full">
        <Skeleton />
      </DataTableCell>
    );
  }

  if (!lossPreview) {
    return <DataTableCell>-</DataTableCell>;
  }

  return (
    <DataTableCell>
      <CurrencyValue currency="USD" value={lossPreview.totalLoss} />
    </DataTableCell>
  );
};
