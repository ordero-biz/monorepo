import type { UnitOfMeasurementSelection } from '@/lib/domain/units-of-measurement/types';
import type { CreateProductVariantValues } from './types';

export const getCreateProductVariantDefaultValues = (
  defaultUnitOfMeasurement: UnitOfMeasurementSelection | null = null
): CreateProductVariantValues => ({
  attributeValueIds: [],
  barcode: '',
  description: '',
  name: '',
  sku: '',
  unitOfMeasurement: defaultUnitOfMeasurement,
});
