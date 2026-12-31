import { PRODUCT_STATUS } from '@/lib/domain/products/constants';
import type { ProductVariant } from '@/lib/domain/products/types';
import { UNIT_OF_MEASUREMENT_STATUS } from '@/lib/domain/units-of-measurement/constants';
import type { UnitOfMeasurement } from '@/lib/domain/units-of-measurement/types';
import { getSharedActiveUnitOfMeasurement } from './getSharedActiveUnitOfMeasurement';

const piece: UnitOfMeasurement = {
  id: 3,
  name: 'Piece',
  symbol: 'pc',
  status: UNIT_OF_MEASUREMENT_STATUS.ACTIVE,
  comment: 'Ignored in selection',
};

const kilogram: UnitOfMeasurement = {
  id: 4,
  name: 'Kilogram',
  symbol: 'kg',
  status: UNIT_OF_MEASUREMENT_STATUS.ACTIVE,
};

const draftPiece: UnitOfMeasurement = {
  ...piece,
  status: UNIT_OF_MEASUREMENT_STATUS.DRAFT,
};

const createVariant = (
  id: number,
  unitOfMeasurement: UnitOfMeasurement
): ProductVariant => ({
  id,
  name: `Variant ${id}`,
  description: '',
  status: PRODUCT_STATUS.DRAFT,
  sku: `SKU-${id}`,
  barcode: `100000${id}`,
  unitOfMeasurement,
  createdAt: '2026-07-03T07:20:30.291Z',
  productVariantAttributeValues: [],
});

describe('getSharedActiveUnitOfMeasurement', () => {
  it('returns null when there are no variants', () => {
    expect(getSharedActiveUnitOfMeasurement([])).toBeNull();
  });

  it('returns the shared selection when every variant uses the same active unit', () => {
    expect(
      getSharedActiveUnitOfMeasurement([
        createVariant(1, piece),
        createVariant(2, { ...piece }),
      ])
    ).toEqual({
      id: 3,
      name: 'Piece',
      symbol: 'pc',
      status: UNIT_OF_MEASUREMENT_STATUS.ACTIVE,
    });
  });

  it('returns null when variants use different units', () => {
    expect(
      getSharedActiveUnitOfMeasurement([
        createVariant(1, piece),
        createVariant(2, kilogram),
      ])
    ).toBeNull();
  });

  it('returns null when any variant uses a draft unit', () => {
    expect(
      getSharedActiveUnitOfMeasurement([
        createVariant(1, draftPiece),
        createVariant(2, piece),
      ])
    ).toBeNull();
    expect(
      getSharedActiveUnitOfMeasurement([
        createVariant(1, piece),
        createVariant(2, draftPiece),
      ])
    ).toBeNull();
  });
});
