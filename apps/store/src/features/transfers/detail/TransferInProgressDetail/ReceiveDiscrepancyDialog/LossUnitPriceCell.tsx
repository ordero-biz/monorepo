import { useLocalization } from '@ordero/localization/react';
import { DataTableCell, Skeleton } from '@ordero/ui';
import { CurrencyValue } from '@/lib/components/CurrencyValue';
import type { LossValueCellProps } from './types';
import { getLossUnitCosts } from './utils/lossPreview';

export const LossUnitPriceCell = ({
  lossPreview,
  loading,
}: LossValueCellProps) => {
  const { formatNumber } = useLocalization();

  if (loading) {
    return (
      <DataTableCell width="full">
        <Skeleton />
      </DataTableCell>
    );
  }

  const unitCosts = getLossUnitCosts(lossPreview?.lossAllocations ?? []);

  if (unitCosts.length === 0) {
    return <DataTableCell>-</DataTableCell>;
  }

  return (
    <DataTableCell>
      <div className="flex flex-col">
        {unitCosts.map(({ unitCost, quantity }) => (
          <span key={unitCost}>
            {unitCosts.length > 1 ? `${formatNumber(quantity)} × ` : null}
            <CurrencyValue currency="USD" value={unitCost} />
          </span>
        ))}
      </div>
    </DataTableCell>
  );
};
