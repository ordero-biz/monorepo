import type { ProductVariant } from '@/lib/domain/products/types';
import { UNIT_OF_MEASUREMENT_STATUS } from '@/lib/domain/units-of-measurement/constants';
import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';

export const getSharedActiveUnitOfMeasurement = (
  variants: ProductVariant[]
): UnitOfMeasurementSelection | null => {
  const firstUnit = variants[0]?.unitOfMeasurement;

  if (!firstUnit || firstUnit.status !== UNIT_OF_MEASUREMENT_STATUS.ACTIVE) {
    return null;
  }

  const allShareUnit = variants.every(
    ({ unitOfMeasurement }) =>
      unitOfMeasurement.status === UNIT_OF_MEASUREMENT_STATUS.ACTIVE &&
      unitOfMeasurement.id === firstUnit.id
  );

  if (!allShareUnit) {
    return null;
  }

  return {
    id: firstUnit.id,
    name: firstUnit.name,
    symbol: firstUnit.symbol,
    status: firstUnit.status,
  };
};
