'use client';

import { useLocalization } from '@ordero/localization/react';
import { DataTableCell } from '@ordero/ui';
import {
  getUnitOfMeasurementLabel,
  getUnitOfMeasurementShortLabel,
} from '@/lib/domain/units-of-measurement/utils';
import type { QuantityTableCellProps } from './types';

export const QuantityTableCell = ({
  quantity,
  unitOfMeasurement,
}: QuantityTableCellProps) => {
  const { formatNumber } = useLocalization();

  return (
    <DataTableCell>
      <span
        className="tabular-nums"
        title={getUnitOfMeasurementLabel(unitOfMeasurement)}
      >
        {formatNumber(quantity)}{' '}
        {getUnitOfMeasurementShortLabel(unitOfMeasurement)}
      </span>
    </DataTableCell>
  );
};
