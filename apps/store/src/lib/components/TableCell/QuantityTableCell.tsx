'use client';

import { useLocalization } from '@ordero/localization/react';
import { DataTableCell } from '@ordero/ui';
import type { QuantityTableCellProps } from './types';

export const QuantityTableCell = ({
  quantity,
  unitOfMeasurement,
}: QuantityTableCellProps) => {
  const { formatNumber } = useLocalization();
  const unitLabel = unitOfMeasurement.symbol
    ? `${unitOfMeasurement.name} (${unitOfMeasurement.symbol})`
    : unitOfMeasurement.name;

  return (
    <DataTableCell>
      <span className="tabular-nums">
        {formatNumber(quantity)} {unitLabel}
      </span>
    </DataTableCell>
  );
};
